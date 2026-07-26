/** 省级行政区划代码与别名，用于加载省级 geoJSON */
export const PROVINCE_META = {
  北京市: { code: '110000', aliases: ['北京'] },
  天津市: { code: '120000', aliases: ['天津'] },
  河北省: { code: '130000', aliases: ['河北'] },
  山西省: { code: '140000', aliases: ['山西'] },
  内蒙古自治区: { code: '150000', aliases: ['内蒙古'] },
  辽宁省: { code: '210000', aliases: ['辽宁'] },
  吉林省: { code: '220000', aliases: ['吉林'] },
  黑龙江省: { code: '230000', aliases: ['黑龙江'] },
  上海市: { code: '310000', aliases: ['上海'] },
  江苏省: { code: '320000', aliases: ['江苏'] },
  浙江省: { code: '330000', aliases: ['浙江'] },
  安徽省: { code: '340000', aliases: ['安徽'] },
  福建省: { code: '350000', aliases: ['福建'] },
  江西省: { code: '360000', aliases: ['江西'] },
  山东省: { code: '370000', aliases: ['山东'] },
  河南省: { code: '410000', aliases: ['河南'] },
  湖北省: { code: '420000', aliases: ['湖北'] },
  湖南省: { code: '430000', aliases: ['湖南'] },
  广东省: { code: '440000', aliases: ['广东'] },
  广西壮族自治区: { code: '450000', aliases: ['广西'] },
  海南省: { code: '460000', aliases: ['海南'] },
  重庆市: { code: '500000', aliases: ['重庆'] },
  四川省: { code: '510000', aliases: ['四川'] },
  贵州省: { code: '520000', aliases: ['贵州'] },
  云南省: { code: '530000', aliases: ['云南'] },
  西藏自治区: { code: '540000', aliases: ['西藏'] },
  陕西省: { code: '610000', aliases: ['陕西'] },
  甘肃省: { code: '620000', aliases: ['甘肃'] },
  青海省: { code: '630000', aliases: ['青海'] },
  宁夏回族自治区: { code: '640000', aliases: ['宁夏'] },
  新疆维吾尔自治区: { code: '650000', aliases: ['新疆'] },
  台湾省: { code: '710000', aliases: ['台湾'] },
  香港特别行政区: { code: '810000', aliases: ['香港'] },
  澳门特别行政区: { code: '820000', aliases: ['澳门'] }
}

export function resolveProvince(name = '') {
  if (PROVINCE_META[name]) {
    return { name, ...PROVINCE_META[name] }
  }
  for (const [full, meta] of Object.entries(PROVINCE_META)) {
    if (meta.aliases.includes(name) || full.includes(name) || name.includes(full.replace(/(省|市|自治区|特别行政区|壮族|回族|维吾尔)/g, ''))) {
      return { name: full, ...meta }
    }
  }
  return null
}

export function provinceGeoUrl(code) {
  return `https://geo.datav.aliyun.com/areas_v3/bound/${code}_full.json`
}
