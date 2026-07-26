import { Router } from 'express'
import path from 'path'
import fs from 'fs'
import { getDb, setDbPath, getDbPath } from '../db/index.js'
import { authRequired, requireRole } from '../middleware/auth.js'

const router = Router()
router.use(authRequired)

router.get('/db', requireRole('admin'), (req, res) => {
  const db = getDb()
  const list = db.prepare('SELECT * FROM db_settings ORDER BY id DESC').all()
  res.json({
    code: 0,
    data: {
      currentPath: getDbPath(),
      list
    }
  })
})

router.post('/db', requireRole('admin'), (req, res) => {
  const {
    name = '自定义连接',
    db_type = 'sqlite',
    host = '',
    port = null,
    database_name = '',
    username = '',
    password = '',
    file_path = '',
    is_active = 0
  } = req.body || {}

  const db = getDb()
  if (Number(is_active) === 1) {
    db.prepare('UPDATE db_settings SET is_active = 0').run()
  }
  const result = db.prepare(`
    INSERT INTO db_settings (name, db_type, host, port, database_name, username, password, file_path, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(name, db_type, host, port, database_name, username, password, file_path, Number(is_active))

  if (Number(is_active) === 1 && db_type === 'sqlite' && file_path) {
    if (!fs.existsSync(file_path)) {
      return res.status(400).json({ code: 400, message: 'SQLite 文件不存在: ' + file_path })
    }
    setDbPath(path.resolve(file_path))
  }

  res.json({ code: 0, message: '连接配置已保存', data: { id: result.lastInsertRowid } })
})

router.put('/db/:id/activate', requireRole('admin'), (req, res) => {
  const id = Number(req.params.id)
  const db = getDb()
  const row = db.prepare('SELECT * FROM db_settings WHERE id = ?').get(id)
  if (!row) return res.status(404).json({ code: 404, message: '配置不存在' })
  if (row.db_type === 'sqlite') {
    const target = row.file_path || getDbPath()
    if (!fs.existsSync(target)) {
      return res.status(400).json({ code: 400, message: '数据库文件不存在' })
    }
    db.prepare('UPDATE db_settings SET is_active = 0').run()
    db.prepare('UPDATE db_settings SET is_active = 1 WHERE id = ?').run(id)
    setDbPath(path.resolve(target))
  } else {
    db.prepare('UPDATE db_settings SET is_active = 0').run()
    db.prepare('UPDATE db_settings SET is_active = 1 WHERE id = ?').run(id)
  }
  res.json({ code: 0, message: '已切换数据库连接', data: { currentPath: getDbPath() } })
})

router.delete('/db/:id', requireRole('admin'), (req, res) => {
  const id = Number(req.params.id)
  const db = getDb()
  const row = db.prepare('SELECT * FROM db_settings WHERE id = ?').get(id)
  if (!row) return res.status(404).json({ code: 404, message: '配置不存在' })
  if (row.is_active) {
    return res.status(400).json({ code: 400, message: '不能删除当前激活连接' })
  }
  db.prepare('DELETE FROM db_settings WHERE id = ?').run(id)
  res.json({ code: 0, message: '删除成功' })
})

router.get('/test-db', requireRole('admin'), (req, res) => {
  try {
    const db = getDb()
    const tables = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' ORDER BY name`).all()
    res.json({
      code: 0,
      message: '连接正常',
      data: { path: getDbPath(), tables: tables.map((t) => t.name) }
    })
  } catch (e) {
    res.status(500).json({ code: 500, message: '连接失败: ' + e.message })
  }
})

export default router
