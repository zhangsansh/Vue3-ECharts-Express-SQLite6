<template>
  <el-card>
    <div class="toolbar">
      <el-input v-model="query.keyword" placeholder="关键词" clearable style="width: 180px" />
      <el-select v-model="query.province" clearable filterable placeholder="省份" style="width: 160px">
        <el-option v-for="p in meta.provinces" :key="p" :label="p" :value="p" />
      </el-select>
      <el-select v-model="query.disease_type" clearable filterable placeholder="病害类型" style="width: 160px">
        <el-option v-for="d in meta.diseases" :key="d" :label="d" :value="d" />
      </el-select>
      <el-button type="primary" @click="load">查询</el-button>
      <el-button v-if="store.canEdit" type="success" @click="openDialog()">新增</el-button>
      <el-upload v-if="store.canEdit" :show-file-list="false" :http-request="onImport" accept=".xlsx,.xls,.csv">
        <el-button>导入Excel</el-button>
      </el-upload>
      <el-button @click="onExport">导出Excel</el-button>
    </div>

    <el-table :data="list" stripe border height="560">
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column prop="province" label="省份" width="120" />
      <el-table-column prop="region" label="地区" width="100" />
      <el-table-column prop="disease_type" label="病害类型" width="120" />
      <el-table-column prop="severity" label="严重度" width="90" />
      <el-table-column prop="sample_count" label="样本数" width="90" />
      <el-table-column prop="accuracy" label="准确率%" width="100" />
      <el-table-column prop="temperature" label="温度" width="80" />
      <el-table-column prop="humidity" label="湿度" width="80" />
      <el-table-column prop="detect_date" label="检测日期" width="120" />
      <el-table-column prop="remark" label="备注" min-width="140" show-overflow-tooltip />
      <el-table-column v-if="store.canEdit" label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openDialog(row)">编辑</el-button>
          <el-button link type="danger" @click="onDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="pager">
      <el-pagination
        v-model:current-page="query.page"
        v-model:page-size="query.pageSize"
        layout="total, prev, pager, next, sizes"
        :total="total"
        :page-sizes="[10, 20, 50, 100]"
        @change="load"
      />
    </div>

    <el-dialog v-model="visible" :title="form.id ? '编辑记录' : '新增记录'" width="640px">
      <el-form label-width="90px" :model="form">
        <el-row :gutter="12">
          <el-col :span="12"><el-form-item label="省份"><el-input v-model="form.province" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="地区"><el-input v-model="form.region" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="病害类型"><el-input v-model="form.disease_type" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="严重度"><el-input-number v-model="form.severity" :min="0" :max="100" style="width:100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="样本数"><el-input-number v-model="form.sample_count" :min="0" style="width:100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="准确率"><el-input-number v-model="form.accuracy" :min="0" :max="100" style="width:100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="温度"><el-input-number v-model="form.temperature" style="width:100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="湿度"><el-input-number v-model="form.humidity" style="width:100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="年份"><el-input-number v-model="form.year" style="width:100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="月份"><el-input-number v-model="form.month" :min="1" :max="12" style="width:100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="检测日期"><el-input v-model="form.detect_date" placeholder="YYYY-MM-DD" /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="备注"><el-input v-model="form.remark" type="textarea" /></el-form-item></el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { saveAs } from 'file-saver'
import {
  createDiseaseApi, deleteDiseaseApi, exportDiseasesApi, getDiseaseMetaApi,
  getDiseasesApi, importDiseasesApi, updateDiseaseApi
} from '@/api'
import { useUserStore } from '@/stores/user'

const store = useUserStore()
const query = reactive({ page: 1, pageSize: 20, keyword: '', province: '', disease_type: '' })
const list = ref([])
const total = ref(0)
const meta = reactive({ provinces: [], diseases: [] })
const visible = ref(false)
const form = reactive({
  id: null, province: '', region: '', disease_type: '', severity: 0, sample_count: 0,
  accuracy: 0, temperature: 20, humidity: 60, year: 2025, month: 1, detect_date: '', remark: ''
})

async function load() {
  const res = await getDiseasesApi(query)
  list.value = res.data.list
  total.value = res.data.total
}

async function loadMeta() {
  const res = await getDiseaseMetaApi()
  meta.provinces = res.data.provinces
  meta.diseases = res.data.diseases
}

function openDialog(row) {
  if (row) Object.assign(form, row)
  else Object.assign(form, {
    id: null, province: '', region: '', disease_type: '', severity: 0, sample_count: 0,
    accuracy: 0, temperature: 20, humidity: 60, year: 2025, month: 1, detect_date: '', remark: ''
  })
  visible.value = true
}

async function save() {
  if (form.id) await updateDiseaseApi(form.id, form)
  else await createDiseaseApi(form)
  ElMessage.success('保存成功')
  visible.value = false
  load()
  loadMeta()
}

async function onDelete(row) {
  await ElMessageBox.confirm('确认删除该记录？', '提示')
  await deleteDiseaseApi(row.id)
  ElMessage.success('删除成功')
  load()
}

async function onImport({ file }) {
  const fd = new FormData()
  fd.append('file', file)
  await importDiseasesApi(fd)
  ElMessage.success('导入成功')
  load()
  loadMeta()
}

async function onExport() {
  const res = await exportDiseasesApi()
  saveAs(new Blob([res.data]), 'disease_records.xlsx')
}

onMounted(() => {
  load()
  loadMeta()
})
</script>

<style scoped>
.toolbar { display: flex; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
.pager { margin-top: 14px; display: flex; justify-content: flex-end; }
</style>
