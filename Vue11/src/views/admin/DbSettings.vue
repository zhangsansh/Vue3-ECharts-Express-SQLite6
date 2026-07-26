<template>
  <el-card>
    <div class="toolbar">
      <el-alert :title="`当前连接：${currentPath}`" type="success" show-icon :closable="false" />
      <div class="btns">
        <el-button type="primary" @click="openDialog()">新增连接</el-button>
        <el-button @click="onTest">测试连接</el-button>
      </div>
    </div>

    <el-table :data="list" border stripe>
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column prop="name" label="名称" />
      <el-table-column prop="db_type" label="类型" width="100" />
      <el-table-column prop="host" label="主机" />
      <el-table-column prop="port" label="端口" width="90" />
      <el-table-column prop="database_name" label="库名" />
      <el-table-column prop="file_path" label="SQLite路径" min-width="220" show-overflow-tooltip />
      <el-table-column prop="is_active" label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.is_active ? 'success' : 'info'">{{ row.is_active ? '激活' : '未激活' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200">
        <template #default="{ row }">
          <el-button link type="primary" :disabled="!!row.is_active" @click="activate(row)">启用</el-button>
          <el-button link type="danger" :disabled="!!row.is_active" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="visible" title="数据库连接设置" width="560px">
      <el-form label-width="100px">
        <el-form-item label="名称"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="类型">
          <el-select v-model="form.db_type" style="width:100%">
            <el-option label="SQLite" value="sqlite" />
            <el-option label="MySQL" value="mysql" />
            <el-option label="PostgreSQL" value="postgres" />
          </el-select>
        </el-form-item>
        <template v-if="form.db_type === 'sqlite'">
          <el-form-item label="文件路径"><el-input v-model="form.file_path" placeholder="绝对路径，如 D:/data/tea.db" /></el-form-item>
        </template>
        <template v-else>
          <el-form-item label="主机"><el-input v-model="form.host" /></el-form-item>
          <el-form-item label="端口"><el-input-number v-model="form.port" style="width:100%" /></el-form-item>
          <el-form-item label="数据库名"><el-input v-model="form.database_name" /></el-form-item>
          <el-form-item label="用户名"><el-input v-model="form.username" /></el-form-item>
          <el-form-item label="密码"><el-input v-model="form.password" show-password /></el-form-item>
        </template>
        <el-form-item label="立即启用"><el-switch v-model="form.is_active" :active-value="1" :inactive-value="0" /></el-form-item>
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
import {
  activateDbSettingApi, createDbSettingApi, deleteDbSettingApi, getDbSettingsApi, testDbApi
} from '@/api'

const list = ref([])
const currentPath = ref('')
const visible = ref(false)
const form = reactive({
  name: '', db_type: 'sqlite', host: '127.0.0.1', port: 3306,
  database_name: '', username: '', password: '', file_path: '', is_active: 0
})

async function load() {
  const res = await getDbSettingsApi()
  list.value = res.data.list
  currentPath.value = res.data.currentPath
}

function openDialog() {
  Object.assign(form, {
    name: '新连接', db_type: 'sqlite', host: '127.0.0.1', port: 3306,
    database_name: '', username: '', password: '', file_path: currentPath.value, is_active: 0
  })
  visible.value = true
}

async function save() {
  await createDbSettingApi(form)
  ElMessage.success('保存成功')
  visible.value = false
  load()
}

async function activate(row) {
  await activateDbSettingApi(row.id)
  ElMessage.success('已切换连接')
  load()
}

async function remove(row) {
  await ElMessageBox.confirm('确认删除该连接配置？', '提示')
  await deleteDbSettingApi(row.id)
  ElMessage.success('删除成功')
  load()
}

async function onTest() {
  const res = await testDbApi()
  ElMessage.success(`${res.message}，表：${res.data.tables.join(', ')}`)
}

onMounted(load)
</script>

<style scoped>
.toolbar { margin-bottom: 14px; display: grid; gap: 12px; }
.btns { display: flex; gap: 10px; }
</style>
