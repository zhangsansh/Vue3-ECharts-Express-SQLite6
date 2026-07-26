import Database from 'better-sqlite3'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const defaultPath = path.join(__dirname, 'tea_disease.db')

let dbPath = defaultPath
let db = null

export function getDb() {
  if (!db) {
    if (!fs.existsSync(dbPath)) {
      throw new Error('数据库文件不存在，请先运行 npm run init-db')
    }
    db = new Database(dbPath)
    db.pragma('journal_mode = WAL')
  }
  return db
}

export function setDbPath(newPath) {
  if (db) {
    db.close()
    db = null
  }
  dbPath = newPath
  return getDb()
}

export function getDbPath() {
  return dbPath
}
