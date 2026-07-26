import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { getDb } from '../db/index.js'
import { authRequired, requireRole } from '../middleware/auth.js'

const router = Router()

router.use(authRequired)

router.get('/', requireRole('admin'), (req, res) => {
  const db = getDb()
  const { keyword = '', role = '' } = req.query
  let sql = 'SELECT id, username, phone, role, real_name, status, created_at, updated_at FROM users WHERE 1=1'
  const params = []
  if (keyword) {
    sql += ' AND (username LIKE ? OR phone LIKE ? OR real_name LIKE ?)'
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`)
  }
  if (role) {
    sql += ' AND role = ?'
    params.push(role)
  }
  sql += ' ORDER BY id DESC'
  res.json({ code: 0, data: db.prepare(sql).all(...params) })
})

router.post('/', requireRole('admin'), (req, res) => {
  const { username, password, phone, role = 'user', real_name = '' } = req.body || {}
  if (!username || !password) {
    return res.status(400).json({ code: 400, message: '用户名和密码必填' })
  }
  const db = getDb()
  try {
    const result = db.prepare(`
      INSERT INTO users (username, password, phone, role, real_name)
      VALUES (?, ?, ?, ?, ?)
    `).run(username, bcrypt.hashSync(password, 10), phone || null, role, real_name)
    res.json({ code: 0, message: '创建成功', data: { id: result.lastInsertRowid } })
  } catch (e) {
    res.status(400).json({ code: 400, message: '创建失败：' + e.message })
  }
})

router.put('/:id', requireRole('admin'), (req, res) => {
  const id = Number(req.params.id)
  const { phone, role, real_name, status, password } = req.body || {}
  const db = getDb()
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id)
  if (!user) return res.status(404).json({ code: 404, message: '用户不存在' })

  const nextPassword = password ? bcrypt.hashSync(password, 10) : user.password
  db.prepare(`
    UPDATE users SET phone = ?, role = ?, real_name = ?, status = ?, password = ?,
    updated_at = datetime('now','localtime') WHERE id = ?
  `).run(
    phone ?? user.phone,
    role ?? user.role,
    real_name ?? user.real_name,
    status ?? user.status,
    nextPassword,
    id
  )
  res.json({ code: 0, message: '更新成功' })
})

router.delete('/:id', requireRole('admin'), (req, res) => {
  const id = Number(req.params.id)
  if (id === req.user.id) {
    return res.status(400).json({ code: 400, message: '不能删除当前登录用户' })
  }
  const db = getDb()
  db.prepare('DELETE FROM users WHERE id = ?').run(id)
  res.json({ code: 0, message: '删除成功' })
})

export default router
