import { Router } from 'express'
import { getDb } from '../db/index.js'
import { authRequired, requireRole } from '../middleware/auth.js'

const router = Router()
const runningJobs = new Map()

router.use(authRequired)

router.get('/sessions', (req, res) => {
  const db = getDb()
  const list = db.prepare('SELECT * FROM training_sessions ORDER BY id DESC').all()
  res.json({ code: 0, data: list })
})

router.get('/sessions/:id/metrics', (req, res) => {
  const db = getDb()
  const metrics = db.prepare(
    'SELECT * FROM training_metrics WHERE session_id = ? ORDER BY epoch'
  ).all(Number(req.params.id))
  const session = db.prepare('SELECT * FROM training_sessions WHERE id = ?').get(Number(req.params.id))
  res.json({ code: 0, data: { session, metrics } })
})

router.post('/sessions', requireRole('admin', 'operator'), (req, res) => {
  const {
    name = '茶叶病害训练任务',
    model_type = 'ResNet50',
    learning_rate = 0.001,
    batch_size = 32,
    epochs = 30
  } = req.body || {}
  const db = getDb()
  const result = db.prepare(`
    INSERT INTO training_sessions
    (name, model_type, learning_rate, batch_size, epochs, current_epoch, status, created_by, started_at)
    VALUES (?, ?, ?, ?, ?, 0, 'running', ?, datetime('now','localtime'))
  `).run(name, model_type, learning_rate, batch_size, epochs, req.user.id)

  const sessionId = Number(result.lastInsertRowid)
  startSimulation(sessionId, { learning_rate, batch_size, epochs })
  res.json({ code: 0, message: '训练已启动', data: { id: sessionId } })
})

router.put('/sessions/:id/params', requireRole('admin', 'operator'), (req, res) => {
  const id = Number(req.params.id)
  const { learning_rate, batch_size } = req.body || {}
  const db = getDb()
  const session = db.prepare('SELECT * FROM training_sessions WHERE id = ?').get(id)
  if (!session) return res.status(404).json({ code: 404, message: '训练任务不存在' })
  if (session.status !== 'running') {
    return res.status(400).json({ code: 400, message: '仅运行中的任务可动态调参' })
  }
  db.prepare('UPDATE training_sessions SET learning_rate = ?, batch_size = ? WHERE id = ?').run(
    learning_rate ?? session.learning_rate,
    batch_size ?? session.batch_size,
    id
  )
  const job = runningJobs.get(id)
  if (job) {
    if (learning_rate != null) job.learning_rate = Number(learning_rate)
    if (batch_size != null) job.batch_size = Number(batch_size)
  }
  res.json({ code: 0, message: '参数已更新，将在下一轮 epoch 生效' })
})

router.post('/sessions/:id/stop', requireRole('admin', 'operator'), (req, res) => {
  const id = Number(req.params.id)
  const job = runningJobs.get(id)
  if (job?.timer) clearInterval(job.timer)
  runningJobs.delete(id)
  getDb().prepare(`
    UPDATE training_sessions SET status='stopped', finished_at=datetime('now','localtime') WHERE id=?
  `).run(id)
  res.json({ code: 0, message: '训练已停止' })
})

function startSimulation(sessionId, params) {
  const state = {
    epoch: 0,
    learning_rate: Number(params.learning_rate),
    batch_size: Number(params.batch_size),
    epochs: Number(params.epochs),
    best_acc: 0
  }
  const timer = setInterval(() => {
    const db = getDb()
    const session = db.prepare('SELECT * FROM training_sessions WHERE id = ?').get(sessionId)
    if (!session || session.status !== 'running') {
      clearInterval(timer)
      runningJobs.delete(sessionId)
      return
    }
    state.epoch += 1
    const progress = state.epoch / state.epochs
    const train_loss = Number((1.8 * Math.exp(-2.2 * progress) + 0.08 + Math.random() * 0.04).toFixed(4))
    const val_loss = Number((1.9 * Math.exp(-2.0 * progress) + 0.12 + Math.random() * 0.05).toFixed(4))
    const train_acc = Number(Math.min(0.99, 0.45 + progress * 0.52 + Math.random() * 0.015).toFixed(4))
    const val_acc = Number(Math.min(0.97, 0.4 + progress * 0.5 + Math.random() * 0.015).toFixed(4))
    state.best_acc = Math.max(state.best_acc, val_acc)

    db.prepare(`
      INSERT INTO training_metrics
      (session_id, epoch, train_loss, val_loss, train_acc, val_acc, learning_rate, batch_size)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(sessionId, state.epoch, train_loss, val_loss, train_acc, val_acc, state.learning_rate, state.batch_size)

    const done = state.epoch >= state.epochs
    db.prepare(`
      UPDATE training_sessions SET
        current_epoch=?, train_loss=?, val_loss=?, train_acc=?, val_acc=?, best_acc=?,
        learning_rate=?, batch_size=?,
        status=?, finished_at=CASE WHEN ? THEN datetime('now','localtime') ELSE finished_at END
      WHERE id=?
    `).run(
      state.epoch, train_loss, val_loss, train_acc, val_acc, state.best_acc,
      state.learning_rate, state.batch_size,
      done ? 'completed' : 'running', done ? 1 : 0, sessionId
    )

    if (done) {
      clearInterval(timer)
      runningJobs.delete(sessionId)
    }
  }, 1200)
  runningJobs.set(sessionId, { ...state, timer })
}

export default router
