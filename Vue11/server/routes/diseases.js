import { Router } from 'express'
import multer from 'multer'
import XLSX from 'xlsx'
import { getDb } from '../db/index.js'
import { authRequired, requireRole } from '../middleware/auth.js'

const router = Router()
const upload = multer({ storage: multer.memoryStorage() })

router.use(authRequired)

router.get('/', (req, res) => {
  const db = getDb()
  const {
    page = 1,
    pageSize = 20,
    keyword = '',
    province = '',
    disease_type = '',
    region = ''
  } = req.query
  const offset = (Number(page) - 1) * Number(pageSize)
  let where = 'WHERE 1=1'
  const params = []
  if (keyword) {
    where += ' AND (region LIKE ? OR remark LIKE ? OR disease_type LIKE ?)'
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`)
  }
  if (province) {
    where += ' AND province = ?'
    params.push(province)
  }
  if (disease_type) {
    where += ' AND disease_type = ?'
    params.push(disease_type)
  }
  if (region) {
    where += ' AND (region = ? OR province = ?)'
    params.push(region, region)
  }
  const total = db.prepare(`SELECT COUNT(*) as c FROM disease_records ${where}`).get(...params).c
  const list = db.prepare(`
    SELECT * FROM disease_records ${where}
    ORDER BY id DESC LIMIT ? OFFSET ?
  `).all(...params, Number(pageSize), offset)
  res.json({ code: 0, data: { list, total, page: Number(page), pageSize: Number(pageSize) } })
})

router.get('/meta', (req, res) => {
  const db = getDb()
  const provinces = db.prepare('SELECT DISTINCT province FROM disease_records WHERE province IS NOT NULL ORDER BY province').all()
  const diseases = db.prepare('SELECT DISTINCT disease_type FROM disease_records ORDER BY disease_type').all()
  const regions = db.prepare('SELECT DISTINCT region FROM disease_records ORDER BY region').all()
  res.json({
    code: 0,
    data: {
      provinces: provinces.map((i) => i.province),
      diseases: diseases.map((i) => i.disease_type),
      regions: regions.map((i) => i.region)
    }
  })
})

router.post('/', requireRole('admin', 'operator'), (req, res) => {
  const body = req.body || {}
  if (!body.region || !body.disease_type) {
    return res.status(400).json({ code: 400, message: '地区和病害类型必填' })
  }
  const db = getDb()
  const result = db.prepare(`
    INSERT INTO disease_records
    (region, province, disease_type, severity, sample_count, accuracy, temperature, humidity, rainfall, year, month, detect_date, remark)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    body.region,
    body.province || '',
    body.disease_type,
    body.severity ?? 0,
    body.sample_count ?? 0,
    body.accuracy ?? 0,
    body.temperature ?? null,
    body.humidity ?? null,
    body.rainfall ?? null,
    body.year ?? new Date().getFullYear(),
    body.month ?? new Date().getMonth() + 1,
    body.detect_date || null,
    body.remark || ''
  )
  res.json({ code: 0, message: '新增成功', data: { id: result.lastInsertRowid } })
})

router.put('/:id', requireRole('admin', 'operator'), (req, res) => {
  const id = Number(req.params.id)
  const body = req.body || {}
  const db = getDb()
  const row = db.prepare('SELECT * FROM disease_records WHERE id = ?').get(id)
  if (!row) return res.status(404).json({ code: 404, message: '记录不存在' })
  db.prepare(`
    UPDATE disease_records SET
      region=?, province=?, disease_type=?, severity=?, sample_count=?, accuracy=?,
      temperature=?, humidity=?, rainfall=?, year=?, month=?, detect_date=?, remark=?,
      updated_at=datetime('now','localtime')
    WHERE id=?
  `).run(
    body.region ?? row.region,
    body.province ?? row.province,
    body.disease_type ?? row.disease_type,
    body.severity ?? row.severity,
    body.sample_count ?? row.sample_count,
    body.accuracy ?? row.accuracy,
    body.temperature ?? row.temperature,
    body.humidity ?? row.humidity,
    body.rainfall ?? row.rainfall,
    body.year ?? row.year,
    body.month ?? row.month,
    body.detect_date ?? row.detect_date,
    body.remark ?? row.remark,
    id
  )
  res.json({ code: 0, message: '更新成功' })
})

router.delete('/:id', requireRole('admin', 'operator'), (req, res) => {
  getDb().prepare('DELETE FROM disease_records WHERE id = ?').run(Number(req.params.id))
  res.json({ code: 0, message: '删除成功' })
})

router.post('/import', requireRole('admin', 'operator'), upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ code: 400, message: '请上传文件' })
  const workbook = XLSX.read(req.file.buffer, { type: 'buffer' })
  const sheet = workbook.Sheets[workbook.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json(sheet)
  const db = getDb()
  const stmt = db.prepare(`
    INSERT INTO disease_records
    (region, province, disease_type, severity, sample_count, accuracy, temperature, humidity, rainfall, year, month, detect_date, remark)
    VALUES (@region, @province, @disease_type, @severity, @sample_count, @accuracy, @temperature, @humidity, @rainfall, @year, @month, @detect_date, @remark)
  `)
  const insertMany = db.transaction((list) => {
    for (const r of list) {
      stmt.run({
        region: r.region || r.地区 || '',
        province: r.province || r.省份 || '',
        disease_type: r.disease_type || r.病害类型 || '',
        severity: Number(r.severity ?? r.严重度 ?? 0),
        sample_count: Number(r.sample_count ?? r.样本数 ?? 0),
        accuracy: Number(r.accuracy ?? r.识别准确率 ?? 0),
        temperature: Number(r.temperature ?? r.温度 ?? 0),
        humidity: Number(r.humidity ?? r.湿度 ?? 0),
        rainfall: Number(r.rainfall ?? r.降雨量 ?? 0),
        year: Number(r.year ?? r.年份 ?? new Date().getFullYear()),
        month: Number(r.month ?? r.月份 ?? 1),
        detect_date: r.detect_date || r.检测日期 || null,
        remark: r.remark || r.备注 || ''
      })
    }
  })
  insertMany(rows)
  res.json({ code: 0, message: `成功导入 ${rows.length} 条数据` })
})

router.get('/export', requireRole('admin', 'operator', 'viewer'), (req, res) => {
  const db = getDb()
  const rows = db.prepare('SELECT * FROM disease_records ORDER BY id DESC').all()
  const worksheet = XLSX.utils.json_to_sheet(rows)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'disease_records')
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  res.setHeader('Content-Disposition', 'attachment; filename=disease_records.xlsx')
  res.send(buffer)
})

export default router
