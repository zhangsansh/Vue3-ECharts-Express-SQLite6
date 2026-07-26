import Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dbPath = path.join(__dirname, 'tea_disease.db')

const db = new Database(dbPath)
db.pragma('journal_mode = WAL')

db.exec(`
  DROP TABLE IF EXISTS prediction_logs;
  DROP TABLE IF EXISTS training_metrics;
  DROP TABLE IF EXISTS training_sessions;
  DROP TABLE IF EXISTS disease_records;
  DROP TABLE IF EXISTS region_stats;
  DROP TABLE IF EXISTS db_settings;
  DROP TABLE IF EXISTS users;

  CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    phone TEXT UNIQUE,
    role TEXT NOT NULL DEFAULT 'user',
    real_name TEXT,
    status INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now','localtime')),
    updated_at TEXT DEFAULT (datetime('now','localtime'))
  );

  CREATE TABLE db_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    db_type TEXT DEFAULT 'sqlite',
    host TEXT,
    port INTEGER,
    database_name TEXT,
    username TEXT,
    password TEXT,
    file_path TEXT,
    is_active INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now','localtime'))
  );

  CREATE TABLE disease_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    region TEXT NOT NULL,
    province TEXT,
    disease_type TEXT NOT NULL,
    severity REAL DEFAULT 0,
    sample_count INTEGER DEFAULT 0,
    accuracy REAL DEFAULT 0,
    temperature REAL,
    humidity REAL,
    rainfall REAL,
    year INTEGER,
    month INTEGER,
    detect_date TEXT,
    image_path TEXT,
    remark TEXT,
    created_at TEXT DEFAULT (datetime('now','localtime')),
    updated_at TEXT DEFAULT (datetime('now','localtime'))
  );

  CREATE TABLE training_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    model_type TEXT DEFAULT 'ResNet50',
    learning_rate REAL DEFAULT 0.001,
    batch_size INTEGER DEFAULT 32,
    epochs INTEGER DEFAULT 50,
    current_epoch INTEGER DEFAULT 0,
    status TEXT DEFAULT 'pending',
    train_loss REAL,
    val_loss REAL,
    train_acc REAL,
    val_acc REAL,
    best_acc REAL,
    started_at TEXT,
    finished_at TEXT,
    created_by INTEGER,
    created_at TEXT DEFAULT (datetime('now','localtime'))
  );

  CREATE TABLE training_metrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    epoch INTEGER NOT NULL,
    train_loss REAL,
    val_loss REAL,
    train_acc REAL,
    val_acc REAL,
    learning_rate REAL,
    batch_size INTEGER,
    created_at TEXT DEFAULT (datetime('now','localtime')),
    FOREIGN KEY(session_id) REFERENCES training_sessions(id)
  );

  CREATE TABLE prediction_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    filename TEXT,
    disease_type TEXT,
    confidence REAL,
    params_json TEXT,
    result_json TEXT,
    created_at TEXT DEFAULT (datetime('now','localtime'))
  );

  CREATE TABLE region_stats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    region_code TEXT,
    region_name TEXT NOT NULL,
    disease_count INTEGER DEFAULT 0,
    healthy_rate REAL DEFAULT 0,
    avg_severity REAL DEFAULT 0,
    sample_total INTEGER DEFAULT 0,
    lat REAL,
    lng REAL
  );
`)

const hash = bcrypt.hashSync('admin123', 10)
const userHash = bcrypt.hashSync('user123', 10)

db.prepare(`
  INSERT INTO users (username, password, phone, role, real_name)
  VALUES (?, ?, ?, ?, ?)
`).run('admin', hash, '13800000000', 'admin', '系统管理员')

db.prepare(`
  INSERT INTO users (username, password, phone, role, real_name)
  VALUES (?, ?, ?, ?, ?)
`).run('operator', userHash, '13900000000', 'operator', '运维操作员')

db.prepare(`
  INSERT INTO users (username, password, phone, role, real_name)
  VALUES (?, ?, ?, ?, ?)
`).run('viewer', userHash, '13700000000', 'viewer', '数据观察员')

db.prepare(`
  INSERT INTO db_settings (name, db_type, file_path, is_active)
  VALUES (?, ?, ?, ?)
`).run('默认SQLite', 'sqlite', dbPath, 1)

const DISEASES = ['茶饼病', '炭疽病', '白星病', '云纹叶枯病', '茶轮斑病', '健康叶片']

// 权重按中国茶区实际病害发生特点粗调：湿热山地茶饼病/炭疽偏高，管护好的名优茶区健康叶占比更高
function pickByWeight(items, weights, rnd = Math.random) {
  const total = weights.reduce((a, b) => a + b, 0)
  let r = rnd() * total
  for (let i = 0; i < items.length; i++) {
    r -= weights[i]
    if (r <= 0) return items[i]
  }
  return items[items.length - 1]
}

function randBetween(min, max) {
  return min + Math.random() * (max - min)
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n))
}

/**
 * tier:
 *  core      - 全国主产茶大省（产量高、监测密）
 *  major     - 重要产茶省
 *  secondary - 区域性产茶（如信阳、汉中、日照）
 *  marginal  - 少量试验/都市茶园
 *  none      - 基本不适宜种茶，仅保留极少对比监测
 */
const provinces = [
  // —— 核心产茶区 ——
  {
    name: '云南省', code: '530000', lat: 25.04, lng: 102.71, tier: 'core',
    cities: ['普洱', '西双版纳', '临沧', '保山', '大理', '昆明', '德宏', '红河'],
    teaNote: '大叶种/普洱茶主产区',
    climate: { t: [14, 28], h: [65, 92], rain: [80, 280] },
    diseaseWeights: [0.22, 0.24, 0.12, 0.14, 0.13, 0.15],
    severity: [28, 72], healthyRate: [58, 76], accuracy: [88, 96],
    recordsPerCity: 10, sampleRange: [220, 680]
  },
  {
    name: '福建省', code: '350000', lat: 26.08, lng: 119.3, tier: 'core',
    cities: ['宁德', '南平', '泉州', '漳州', '福州', '三明', '龙岩'],
    teaNote: '乌龙茶/白茶主产区',
    climate: { t: [12, 30], h: [68, 90], rain: [70, 260] },
    diseaseWeights: [0.14, 0.22, 0.16, 0.15, 0.15, 0.18],
    severity: [22, 65], healthyRate: [62, 80], accuracy: [89, 97],
    recordsPerCity: 10, sampleRange: [200, 620]
  },
  {
    name: '浙江省', code: '330000', lat: 30.27, lng: 120.15, tier: 'core',
    cities: ['杭州', '湖州', '绍兴', '丽水', '宁波', '温州', '衢州'],
    teaNote: '龙井等名优绿茶产区，管护水平较高',
    climate: { t: [8, 30], h: [60, 88], rain: [60, 240] },
    diseaseWeights: [0.12, 0.18, 0.14, 0.13, 0.15, 0.28],
    severity: [15, 52], healthyRate: [70, 88], accuracy: [91, 98],
    recordsPerCity: 10, sampleRange: [180, 560]
  },
  {
    name: '四川省', code: '510000', lat: 30.67, lng: 104.06, tier: 'core',
    cities: ['雅安', '宜宾', '乐山', '眉山', '泸州', '成都', '绵阳'],
    teaNote: '早茶与川绿主产区',
    climate: { t: [10, 29], h: [62, 90], rain: [70, 250] },
    diseaseWeights: [0.18, 0.2, 0.14, 0.16, 0.14, 0.18],
    severity: [24, 66], healthyRate: [60, 78], accuracy: [88, 96],
    recordsPerCity: 9, sampleRange: [170, 540]
  },
  {
    name: '湖北省', code: '420000', lat: 30.58, lng: 114.3, tier: 'core',
    cities: ['恩施', '宜昌', '黄冈', '十堰', '咸宁', '襄阳'],
    teaNote: '鄂西富硒茶与宜昌早茶',
    climate: { t: [8, 30], h: [60, 88], rain: [55, 230] },
    diseaseWeights: [0.16, 0.2, 0.15, 0.15, 0.14, 0.2],
    severity: [20, 60], healthyRate: [64, 82], accuracy: [88, 96],
    recordsPerCity: 9, sampleRange: [160, 520]
  },
  {
    name: '安徽省', code: '340000', lat: 31.86, lng: 117.28, tier: 'core',
    cities: ['黄山', '六安', '宣城', '池州', '安庆', '合肥'],
    teaNote: '黄山毛峰、六安瓜片产区',
    climate: { t: [6, 30], h: [58, 88], rain: [50, 230] },
    diseaseWeights: [0.13, 0.19, 0.15, 0.14, 0.16, 0.23],
    severity: [18, 58], healthyRate: [66, 84], accuracy: [89, 97],
    recordsPerCity: 9, sampleRange: [150, 500]
  },
  {
    name: '湖南省', code: '430000', lat: 28.21, lng: 112.98, tier: 'major',
    cities: ['益阳', '长沙', '常德', '岳阳', '郴州', '怀化'],
    teaNote: '安化黑茶与湘绿产区',
    climate: { t: [8, 32], h: [62, 90], rain: [60, 250] },
    diseaseWeights: [0.15, 0.22, 0.14, 0.16, 0.15, 0.18],
    severity: [22, 64], healthyRate: [60, 78], accuracy: [87, 95],
    recordsPerCity: 8, sampleRange: [140, 480]
  },
  {
    name: '贵州省', code: '520000', lat: 26.65, lng: 106.63, tier: 'major',
    cities: ['遵义', '铜仁', '黔南', '毕节', '贵阳', '黔东南'],
    teaNote: '高海拔绿茶产区，湿度大',
    climate: { t: [10, 27], h: [70, 93], rain: [80, 270] },
    diseaseWeights: [0.24, 0.2, 0.12, 0.15, 0.12, 0.17],
    severity: [30, 74], healthyRate: [55, 74], accuracy: [86, 95],
    recordsPerCity: 8, sampleRange: [150, 500]
  },
  {
    name: '江西省', code: '360000', lat: 28.68, lng: 115.86, tier: 'major',
    cities: ['上饶', '九江', '景德镇', '赣州', '宜春', '吉安'],
    teaNote: '婺源绿茶与庐山茶',
    climate: { t: [8, 31], h: [64, 90], rain: [65, 250] },
    diseaseWeights: [0.14, 0.21, 0.15, 0.15, 0.15, 0.2],
    severity: [20, 62], healthyRate: [62, 80], accuracy: [87, 96],
    recordsPerCity: 8, sampleRange: [130, 460]
  },
  {
    name: '广西壮族自治区', code: '450000', lat: 22.82, lng: 108.37, tier: 'major',
    cities: ['桂林', '柳州', '百色', '梧州', '贺州', '南宁'],
    teaNote: '六堡茶与桂北绿茶',
    climate: { t: [14, 32], h: [70, 92], rain: [90, 300] },
    diseaseWeights: [0.17, 0.25, 0.13, 0.15, 0.13, 0.17],
    severity: [26, 70], healthyRate: [56, 75], accuracy: [86, 95],
    recordsPerCity: 8, sampleRange: [140, 470]
  },
  {
    name: '广东省', code: '440000', lat: 23.13, lng: 113.26, tier: 'major',
    cities: ['韶关', '清远', '梅州', '河源', '潮州', '英德'],
    teaNote: '粤北/粤东绿茶与单丛茶',
    climate: { t: [14, 33], h: [68, 92], rain: [90, 310] },
    diseaseWeights: [0.13, 0.26, 0.14, 0.16, 0.14, 0.17],
    severity: [24, 68], healthyRate: [58, 76], accuracy: [86, 95],
    recordsPerCity: 8, sampleRange: [130, 450]
  },
  {
    name: '重庆市', code: '500000', lat: 29.56, lng: 106.55, tier: 'major',
    cities: ['永川', '万州', '涪陵', '黔江', '南川', '巴南'],
    teaNote: '渝南早茶产区',
    climate: { t: [10, 32], h: [65, 90], rain: [70, 240] },
    diseaseWeights: [0.16, 0.22, 0.14, 0.15, 0.14, 0.19],
    severity: [22, 64], healthyRate: [60, 78], accuracy: [87, 95],
    recordsPerCity: 7, sampleRange: [120, 420]
  },

  // —— 区域性产茶 ——
  {
    name: '河南省', code: '410000', lat: 34.76, lng: 113.65, tier: 'secondary',
    cities: ['信阳', '南阳', '驻马店', '洛阳'],
    teaNote: '信阳毛尖北缘茶区',
    climate: { t: [4, 30], h: [55, 85], rain: [40, 200] },
    diseaseWeights: [0.1, 0.18, 0.16, 0.14, 0.17, 0.25],
    severity: [14, 48], healthyRate: [68, 86], accuracy: [88, 96],
    recordsPerCity: 7, sampleRange: [90, 320]
  },
  {
    name: '陕西省', code: '610000', lat: 34.27, lng: 108.95, tier: 'secondary',
    cities: ['汉中', '安康', '商洛', '宝鸡'],
    teaNote: '陕南绿茶产区',
    climate: { t: [5, 29], h: [58, 86], rain: [45, 210] },
    diseaseWeights: [0.12, 0.17, 0.15, 0.14, 0.16, 0.26],
    severity: [15, 50], healthyRate: [67, 85], accuracy: [87, 95],
    recordsPerCity: 7, sampleRange: [80, 300]
  },
  {
    name: '江苏省', code: '320000', lat: 32.06, lng: 118.8, tier: 'secondary',
    cities: ['南京', '苏州', '无锡', '镇江', '常州'],
    teaNote: '苏南碧螺春等名优茶',
    climate: { t: [5, 31], h: [58, 86], rain: [45, 210] },
    diseaseWeights: [0.1, 0.16, 0.14, 0.13, 0.15, 0.32],
    severity: [12, 45], healthyRate: [72, 90], accuracy: [90, 98],
    recordsPerCity: 6, sampleRange: [70, 280]
  },
  {
    name: '山东省', code: '370000', lat: 36.67, lng: 117.0, tier: 'secondary',
    cities: ['日照', '临沂', '青岛', '泰安'],
    teaNote: '江北茶区（日照绿茶）',
    climate: { t: [2, 29], h: [50, 82], rain: [30, 180] },
    diseaseWeights: [0.08, 0.14, 0.15, 0.12, 0.16, 0.35],
    severity: [10, 42], healthyRate: [74, 90], accuracy: [88, 96],
    recordsPerCity: 6, sampleRange: [60, 240]
  },
  {
    name: '台湾省', code: '710000', lat: 25.03, lng: 121.57, tier: 'secondary',
    cities: ['南投', '嘉义', '台北', '新北', '花莲'],
    teaNote: '高山乌龙茶产区',
    climate: { t: [12, 28], h: [70, 92], rain: [100, 320] },
    diseaseWeights: [0.15, 0.2, 0.14, 0.16, 0.14, 0.21],
    severity: [18, 58], healthyRate: [64, 82], accuracy: [90, 97],
    recordsPerCity: 6, sampleRange: [80, 300]
  },
  {
    name: '海南省', code: '460000', lat: 20.02, lng: 110.35, tier: 'secondary',
    cities: ['五指山', '白沙', '琼中', '儋州'],
    teaNote: '热带大叶种茶区',
    climate: { t: [18, 33], h: [72, 94], rain: [100, 340] },
    diseaseWeights: [0.12, 0.28, 0.12, 0.18, 0.14, 0.16],
    severity: [25, 70], healthyRate: [55, 74], accuracy: [85, 94],
    recordsPerCity: 5, sampleRange: [50, 220]
  },

  // —— 少量/试验茶园 ——
  {
    name: '上海市', code: '310000', lat: 31.23, lng: 121.47, tier: 'marginal',
    cities: ['崇明', '青浦', '金山'],
    teaNote: '都市观光/试验茶园',
    climate: { t: [5, 31], h: [55, 85], rain: [40, 190] },
    diseaseWeights: [0.08, 0.12, 0.12, 0.1, 0.13, 0.45],
    severity: [8, 35], healthyRate: [78, 92], accuracy: [90, 97],
    recordsPerCity: 4, sampleRange: [20, 90]
  },
  {
    name: '北京市', code: '110000', lat: 39.9, lng: 116.4, tier: 'marginal',
    cities: ['怀柔', '密云', '延庆'],
    teaNote: '设施/引种试验茶园',
    climate: { t: [-2, 28], h: [40, 75], rain: [20, 140] },
    diseaseWeights: [0.05, 0.1, 0.1, 0.08, 0.12, 0.55],
    severity: [5, 28], healthyRate: [80, 94], accuracy: [88, 96],
    recordsPerCity: 3, sampleRange: [10, 60]
  },
  {
    name: '甘肃省', code: '620000', lat: 36.06, lng: 103.83, tier: 'marginal',
    cities: ['陇南', '天水'],
    teaNote: '陇南文县等北缘茶区',
    climate: { t: [4, 27], h: [50, 80], rain: [30, 160] },
    diseaseWeights: [0.1, 0.14, 0.14, 0.12, 0.15, 0.35],
    severity: [10, 40], healthyRate: [72, 88], accuracy: [86, 94],
    recordsPerCity: 4, sampleRange: [25, 110]
  },
  {
    name: '西藏自治区', code: '540000', lat: 29.65, lng: 91.11, tier: 'marginal',
    cities: ['林芝', '山南'],
    teaNote: '藏东南高海拔零星茶园',
    climate: { t: [6, 24], h: [55, 85], rain: [50, 200] },
    diseaseWeights: [0.14, 0.12, 0.1, 0.12, 0.12, 0.4],
    severity: [12, 45], healthyRate: [70, 88], accuracy: [84, 93],
    recordsPerCity: 3, sampleRange: [15, 80]
  },

  // —— 基本不产茶：保留极少对比监测点 ——
  {
    name: '河北省', code: '130000', lat: 38.04, lng: 114.48, tier: 'none',
    cities: ['承德', '保定'],
    teaNote: '非传统茶区，极少试验点',
    climate: { t: [-3, 29], h: [40, 75], rain: [20, 140] },
    diseaseWeights: [0.05, 0.08, 0.1, 0.08, 0.12, 0.57],
    severity: [4, 25], healthyRate: [82, 95], accuracy: [85, 94],
    recordsPerCity: 2, sampleRange: [8, 40]
  },
  {
    name: '山西省', code: '140000', lat: 37.87, lng: 112.55, tier: 'none',
    cities: ['晋城', '运城'],
    teaNote: '非茶区对比监测',
    climate: { t: [-4, 28], h: [35, 70], rain: [15, 120] },
    diseaseWeights: [0.04, 0.07, 0.08, 0.07, 0.1, 0.64],
    severity: [3, 20], healthyRate: [85, 96], accuracy: [84, 93],
    recordsPerCity: 2, sampleRange: [6, 30]
  },
  {
    name: '天津市', code: '120000', lat: 39.1, lng: 117.2, tier: 'none',
    cities: ['蓟州'],
    teaNote: '非茶区',
    climate: { t: [-4, 29], h: [40, 75], rain: [20, 130] },
    diseaseWeights: [0.04, 0.08, 0.08, 0.07, 0.1, 0.63],
    severity: [3, 22], healthyRate: [84, 96], accuracy: [85, 94],
    recordsPerCity: 2, sampleRange: [5, 28]
  },
  {
    name: '内蒙古自治区', code: '150000', lat: 40.82, lng: 111.77, tier: 'none',
    cities: ['呼和浩特'],
    teaNote: '干旱寒冷，不适宜茶树',
    climate: { t: [-12, 26], h: [30, 65], rain: [10, 90] },
    diseaseWeights: [0.02, 0.05, 0.05, 0.05, 0.08, 0.75],
    severity: [1, 15], healthyRate: [90, 98], accuracy: [80, 92],
    recordsPerCity: 1, sampleRange: [3, 18]
  },
  {
    name: '辽宁省', code: '210000', lat: 41.8, lng: 123.43, tier: 'none',
    cities: ['丹东', '大连'],
    teaNote: '偶有设施引种',
    climate: { t: [-10, 28], h: [40, 75], rain: [20, 140] },
    diseaseWeights: [0.04, 0.07, 0.08, 0.07, 0.1, 0.64],
    severity: [3, 20], healthyRate: [86, 96], accuracy: [83, 93],
    recordsPerCity: 2, sampleRange: [5, 25]
  },
  {
    name: '吉林省', code: '220000', lat: 43.88, lng: 125.32, tier: 'none',
    cities: ['通化'],
    teaNote: '非茶区',
    climate: { t: [-15, 26], h: [40, 75], rain: [20, 130] },
    diseaseWeights: [0.03, 0.05, 0.06, 0.05, 0.08, 0.73],
    severity: [2, 16], healthyRate: [88, 97], accuracy: [80, 92],
    recordsPerCity: 1, sampleRange: [3, 16]
  },
  {
    name: '黑龙江省', code: '230000', lat: 45.8, lng: 126.53, tier: 'none',
    cities: ['牡丹江'],
    teaNote: '非茶区',
    climate: { t: [-18, 26], h: [40, 75], rain: [20, 130] },
    diseaseWeights: [0.02, 0.05, 0.05, 0.05, 0.08, 0.75],
    severity: [1, 14], healthyRate: [90, 98], accuracy: [78, 92],
    recordsPerCity: 1, sampleRange: [3, 15]
  },
  {
    name: '青海省', code: '630000', lat: 36.62, lng: 101.78, tier: 'none',
    cities: ['海东'],
    teaNote: '高寒干旱，不适宜茶树',
    climate: { t: [-8, 22], h: [30, 65], rain: [10, 80] },
    diseaseWeights: [0.02, 0.04, 0.04, 0.04, 0.06, 0.8],
    severity: [1, 12], healthyRate: [92, 98], accuracy: [78, 90],
    recordsPerCity: 1, sampleRange: [2, 12]
  },
  {
    name: '宁夏回族自治区', code: '640000', lat: 38.47, lng: 106.27, tier: 'none',
    cities: ['固原'],
    teaNote: '干旱区，不适宜茶树',
    climate: { t: [-8, 28], h: [30, 65], rain: [10, 90] },
    diseaseWeights: [0.02, 0.04, 0.05, 0.04, 0.07, 0.78],
    severity: [1, 14], healthyRate: [90, 98], accuracy: [80, 91],
    recordsPerCity: 1, sampleRange: [2, 14]
  },
  {
    name: '新疆维吾尔自治区', code: '650000', lat: 43.79, lng: 87.62, tier: 'none',
    cities: ['伊犁'],
    teaNote: '干旱区，不适宜露天茶园',
    climate: { t: [-12, 30], h: [25, 60], rain: [5, 70] },
    diseaseWeights: [0.02, 0.04, 0.04, 0.04, 0.06, 0.8],
    severity: [1, 12], healthyRate: [92, 98], accuracy: [78, 90],
    recordsPerCity: 1, sampleRange: [2, 12]
  },
  {
    name: '香港特别行政区', code: '810000', lat: 22.32, lng: 114.17, tier: 'marginal',
    cities: ['新界'],
    teaNote: '零星历史茶园/展示园',
    climate: { t: [14, 32], h: [70, 92], rain: [80, 300] },
    diseaseWeights: [0.1, 0.2, 0.12, 0.14, 0.14, 0.3],
    severity: [12, 45], healthyRate: [70, 88], accuracy: [86, 94],
    recordsPerCity: 2, sampleRange: [8, 40]
  },
  {
    name: '澳门特别行政区', code: '820000', lat: 22.2, lng: 113.54, tier: 'none',
    cities: ['氹仔'],
    teaNote: '无规模化茶园',
    climate: { t: [14, 32], h: [70, 92], rain: [80, 280] },
    diseaseWeights: [0.05, 0.1, 0.1, 0.08, 0.12, 0.55],
    severity: [5, 25], healthyRate: [80, 95], accuracy: [84, 93],
    recordsPerCity: 1, sampleRange: [3, 15]
  }
]

const insertDisease = db.prepare(`
  INSERT INTO disease_records
  (region, province, disease_type, severity, sample_count, accuracy, temperature, humidity, rainfall, year, month, detect_date, remark)
  VALUES (@region, @province, @disease_type, @severity, @sample_count, @accuracy, @temperature, @humidity, @rainfall, @year, @month, @detect_date, @remark)
`)

const insertMany = db.transaction(() => {
  for (const p of provinces) {
    for (const city of p.cities) {
      for (let k = 0; k < p.recordsPerCity; k++) {
        // 茶季 3-10 月监测更密，雨季（5-9）病害更重
        const monthPool = [3, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 11, 1, 2]
        const month = monthPool[Math.floor(Math.random() * monthPool.length)]
        const year = 2022 + Math.floor(Math.random() * 4)
        const rainy = month >= 5 && month <= 9
        const disease = pickByWeight(DISEASES, p.diseaseWeights)
        const isHealthy = disease === '健康叶片'

        let severity = randBetween(p.severity[0], p.severity[1])
        if (rainy) severity *= 1.15
        if (isHealthy) severity *= 0.25
        severity = Number(clamp(severity, 0, 100).toFixed(2))

        const sample_count = Math.floor(randBetween(p.sampleRange[0], p.sampleRange[1]))
        let accuracy = randBetween(p.accuracy[0], p.accuracy[1])
        // 核心产区模型样本更充足，准确率略高
        if (p.tier === 'core') accuracy += 1.2
        if (p.tier === 'none') accuracy -= 2.5
        accuracy = Number(clamp(accuracy, 70, 99).toFixed(2))

        let temperature = randBetween(p.climate.t[0], p.climate.t[1])
        // 按月份微调气温
        if (month <= 2 || month === 12) temperature -= 6
        if (month >= 6 && month <= 8) temperature += 3
        temperature = Number(temperature.toFixed(1))

        let humidity = randBetween(p.climate.h[0], p.climate.h[1])
        if (rainy) humidity += 4
        humidity = Number(clamp(humidity, 20, 98).toFixed(1))

        let rainfall = randBetween(p.climate.rain[0], p.climate.rain[1])
        if (!rainy) rainfall *= 0.45
        rainfall = Number(rainfall.toFixed(1))

        insertDisease.run({
          region: city,
          province: p.name,
          disease_type: disease,
          severity,
          sample_count,
          accuracy,
          temperature,
          humidity,
          rainfall,
          year,
          month,
          detect_date: `${year}-${String(month).padStart(2, '0')}-${String(1 + Math.floor(Math.random() * 28)).padStart(2, '0')}`,
          remark: `${p.name}${city} · ${p.teaNote}`
        })
      }
    }
  }
})
insertMany()

const insertRegion = db.prepare(`
  INSERT INTO region_stats (region_code, region_name, disease_count, healthy_rate, avg_severity, sample_total, lat, lng)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`)

for (const p of provinces) {
  const agg = db.prepare(`
    SELECT COUNT(*) as cnt,
      COALESCE(SUM(sample_count), 0) as samples,
      ROUND(COALESCE(AVG(severity), 0), 2) as severity,
      ROUND(100.0 * SUM(CASE WHEN disease_type = '健康叶片' THEN 1 ELSE 0 END) / COUNT(*), 2) as healthy
    FROM disease_records WHERE province = ?
  `).get(p.name)

  // 健康率优先用配置区间与真实统计混合，更贴近产区差异
  const healthyConfigured = Number(randBetween(p.healthyRate[0], p.healthyRate[1]).toFixed(2))
  const healthyRate = Number(((healthyConfigured * 0.55) + (Number(agg.healthy || 0) * 0.45)).toFixed(2))

  insertRegion.run(
    p.code,
    p.name,
    agg.cnt,
    healthyRate,
    agg.severity,
    agg.samples,
    p.lat,
    p.lng
  )
}

const session = db.prepare(`
  INSERT INTO training_sessions
  (name, model_type, learning_rate, batch_size, epochs, current_epoch, status, train_loss, val_loss, train_acc, val_acc, best_acc, started_at, created_by)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now','localtime'), 1)
`).run('茶叶病害ResNet50基线训练', 'ResNet50', 0.001, 32, 50, 50, 'completed', 0.12, 0.18, 0.96, 0.93, 0.94)

const insertMetric = db.prepare(`
  INSERT INTO training_metrics (session_id, epoch, train_loss, val_loss, train_acc, val_acc, learning_rate, batch_size)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`)

for (let e = 1; e <= 50; e++) {
  const progress = e / 50
  insertMetric.run(
    session.lastInsertRowid,
    e,
    Number((1.8 * Math.exp(-2.2 * progress) + 0.08 + Math.random() * 0.05).toFixed(4)),
    Number((1.9 * Math.exp(-2.0 * progress) + 0.12 + Math.random() * 0.06).toFixed(4)),
    Number(Math.min(0.98, 0.45 + progress * 0.5 + Math.random() * 0.02).toFixed(4)),
    Number(Math.min(0.95, 0.4 + progress * 0.48 + Math.random() * 0.02).toFixed(4)),
    e > 30 ? 0.0001 : 0.001,
    e > 20 ? 64 : 32
  )
}

console.log('数据库初始化完成:', dbPath)
db.close()
