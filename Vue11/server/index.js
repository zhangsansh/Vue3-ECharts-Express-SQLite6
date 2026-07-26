import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'
import { getDb } from './db/index.js'
import authRoutes from './routes/auth.js'
import userRoutes from './routes/users.js'
import diseaseRoutes from './routes/diseases.js'
import dashboardRoutes from './routes/dashboard.js'
import trainingRoutes from './routes/training.js'
import predictRoutes from './routes/predict.js'
import settingsRoutes from './routes/settings.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dbFile = path.join(__dirname, 'db/tea_disease.db')

if (!fs.existsSync(dbFile)) {
  console.log('数据库不存在，正在初始化...')
  await import('./db/init.js')
}

getDb()

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json({ limit: '20mb' }))
app.use(express.urlencoded({ extended: true }))
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

app.get('/api/health', (_req, res) => {
  res.json({ code: 0, message: 'ok', time: new Date().toISOString() })
})

app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/diseases', diseaseRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/training', trainingRoutes)
app.use('/api/predict', predictRoutes)
app.use('/api/settings', settingsRoutes)

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({ code: 500, message: err.message || '服务器错误' })
})

app.listen(PORT, () => {
  console.log(`茶叶病害识别系统后端已启动: http://localhost:${PORT}`)
})
