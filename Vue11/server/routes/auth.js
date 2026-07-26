import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { getDb } from '../db/index.js'
import { signToken, authRequired } from '../middleware/auth.js'

const router = Router()

router.post('/login', (req, res) => {
  const { username, password, phone, loginType = 'account' } = req.body || {}
  const db = getDb()
  let user

  if (loginType === 'phone') {
    if (!phone || !password) {
      return res.status(400).json({ code: 400, message: '请输入手机号和密码' })
    }
    user = db.prepare('SELECT * FROM users WHERE phone = ? AND status = 1').get(phone)
  } else {
    if (!username || !password) {
      return res.status(400).json({ code: 400, message: '请输入用户名和密码' })
    }
    user = db.prepare('SELECT * FROM users WHERE username = ? AND status = 1').get(username)
  }

  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ code: 401, message: '账号或密码错误' })
  }

  const token = signToken({
    id: user.id,
    username: user.username,
    role: user.role,
    phone: user.phone
  })

  res.json({
    code: 0,
    message: '登录成功',
    data: {
      token,
      user: {
        id: user.id,
        username: user.username,
        phone: user.phone,
        role: user.role,
        real_name: user.real_name
      }
    }
  })
})

router.get('/me', authRequired, (req, res) => {
  const db = getDb()
  const user = db.prepare(
    'SELECT id, username, phone, role, real_name, status, created_at FROM users WHERE id = ?'
  ).get(req.user.id)
  res.json({ code: 0, data: user })
})

export default router
