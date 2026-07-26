<template>
  <div class="jd-login">
    <header class="jd-header">
      <div class="jd-header-inner">
        <div class="logo-area">
          <div class="logo-mark">茶</div>
          <div>
            <div class="logo-title">茶叶病害识别</div>
            <div class="logo-sub">Tea Disease Recognition</div>
          </div>
          <span class="welcome">欢迎登录</span>
        </div>
        <a class="header-link" href="javascript:void(0)">登录页面，调查问卷</a>
      </div>
    </header>

    <section class="jd-banner" :style="{ backgroundImage: `linear-gradient(90deg, rgba(225,37,27,.88), rgba(180,30,20,.55)), var(--theme-login-banner)` }">
      <div class="banner-inner">
        <div class="banner-copy">
          <h2>深度学习驱动的茶叶叶部病害识别</h2>
          <p>实时训练监控 · 动态调参 · 多维数据可视化大屏</p>
          <ul>
            <li>支持账号 / 手机号登录</li>
            <li>角色权限精细管控</li>
            <li>一键进入可视化主页</li>
          </ul>
        </div>

        <div class="login-box">
          <div class="login-tabs">
            <button :class="{ active: loginType === 'account' }" @click="loginType = 'account'">账号登录</button>
            <button :class="{ active: loginType === 'phone' }" @click="loginType = 'phone'">手机号登录</button>
          </div>

          <div class="form-body">
            <div class="msg" v-if="tipsVisible">
              公共场所不建议自动登录，以防账号丢失
              <i @click="tipsVisible = false">×</i>
            </div>

            <div class="field" v-if="loginType === 'account'">
              <span class="icon">👤</span>
              <input v-model="form.username" placeholder="邮箱/用户名/已验证手机" @keyup.enter="onLogin" />
            </div>
            <div class="field" v-else>
              <span class="icon">📱</span>
              <input v-model="form.phone" placeholder="请输入手机号" @keyup.enter="onLogin" />
            </div>
            <div class="field">
              <span class="icon">🔒</span>
              <input v-model="form.password" type="password" placeholder="请输入密码" @keyup.enter="onLogin" />
            </div>

            <div class="extra">
              <label><input v-model="autoLogin" type="checkbox" /> 自动登录</label>
              <a href="javascript:void(0)">忘记密码</a>
            </div>

            <button class="login-btn" :disabled="loading" @click="onLogin">
              {{ loading ? '登录中...' : '登 录' }}
            </button>

            <div class="links">
              <a href="javascript:void(0)">立即注册</a>
              <a href="javascript:void(0)" @click="showPromo = true">活动说明</a>
            </div>

            <div class="demo-tips">
              <div>管理员：admin / admin123</div>
              <div>操作员：operator / user123</div>
              <div>观察员：viewer / user123</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <footer class="jd-footer">
      <div>关于我们 | 联系我们 | 人才招聘 | 商家入驻 | 营销中心 | 手机应用 | 友情链接 | 销售联盟 | 风险监测</div>
      <div class="copy">Copyright © 2026 茶叶叶部病害图像识别系统 All Rights Reserved</div>
    </footer>

    <!-- 京东风格活动弹窗：点击遮罩或关闭按钮可消失 -->
    <div v-if="showPromo" class="promo-mask" @click="closePromo">
      <div class="promo-dialog" @click.stop>
        <button class="close-btn" @click="closePromo">×</button>
        <div class="promo-badge">限时体验</div>
        <h3>茶叶病害智能识别上线</h3>
        <p>登录后即可进入可视化大屏，体验训练监控、参数调试与图像识别全流程。</p>
        <ul>
          <li>四页数据可视化大屏</li>
          <li>动态学习率 / 批次调参</li>
          <li>系统样式主题自定义</li>
        </ul>
        <button class="promo-cta" @click="closePromo">我知道了</button>
        <div class="promo-hint">点击弹窗外任意区域也可关闭</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const store = useUserStore()
const loginType = ref('account')
const loading = ref(false)
const autoLogin = ref(true)
const tipsVisible = ref(true)
const showPromo = ref(false)
const form = reactive({
  username: 'admin',
  phone: '13800000000',
  password: 'admin123'
})

onMounted(() => {
  const closed = sessionStorage.getItem('login-promo-closed')
  if (!closed) showPromo.value = true
})

function closePromo() {
  showPromo.value = false
  sessionStorage.setItem('login-promo-closed', '1')
}

async function onLogin() {
  loading.value = true
  try {
    await store.login({
      loginType: loginType.value,
      username: form.username,
      phone: form.phone,
      password: form.password
    })
    ElMessage.success('登录成功')
    router.push('/screen/map')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
.jd-login {
  min-height: 100vh;
  background: #fff;
  color: #666;
  font-family: var(--theme-font);
}

.jd-header {
  height: 80px;
  background: #fff;
  border-bottom: 1px solid #eee;
}
.jd-header-inner {
  width: min(1200px, 94vw);
  height: 100%;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.logo-area {
  display: flex;
  align-items: center;
  gap: 12px;
}
.logo-mark {
  width: 48px;
  height: 48px;
  border-radius: 10px;
  background: var(--theme-primary, #e1251b);
  color: #fff;
  display: grid;
  place-items: center;
  font-size: 24px;
  font-weight: 700;
}
.logo-title {
  color: #333;
  font-size: 20px;
  font-weight: 700;
  line-height: 1.2;
}
.logo-sub {
  font-size: 12px;
  color: #999;
}
.welcome {
  margin-left: 18px;
  font-size: 22px;
  color: #333;
  font-weight: 400;
}
.header-link {
  color: var(--theme-primary, #e1251b);
  font-size: 12px;
}

.jd-banner {
  min-height: 480px;
  background-size: cover;
  background-position: center;
}
.banner-inner {
  width: min(1200px, 94vw);
  margin: 0 auto;
  min-height: 480px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 40px;
  padding: 30px 0;
}
.banner-copy {
  color: #fff;
  max-width: 520px;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.25);
}
.banner-copy h2 {
  margin: 0 0 12px;
  font-size: 34px;
  font-weight: 700;
}
.banner-copy p {
  margin: 0 0 18px;
  font-size: 16px;
  opacity: 0.95;
}
.banner-copy ul {
  margin: 0;
  padding-left: 18px;
  line-height: 2;
  font-size: 14px;
}

.login-box {
  width: 350px;
  background: #fff;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.18);
}
.login-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  border-bottom: 1px solid #f0f0f0;
}
.login-tabs button {
  height: 54px;
  border: 0;
  background: #fff;
  color: #666;
  font-size: 18px;
  cursor: pointer;
}
.login-tabs button.active {
  color: var(--theme-primary, #e1251b);
  font-weight: 700;
  box-shadow: inset 0 -2px 0 var(--theme-primary, #e1251b);
}
.form-body {
  padding: 20px 24px 24px;
}
.msg {
  position: relative;
  background: #fff6f6;
  border: 1px solid #ffe1e1;
  color: #999;
  font-size: 12px;
  padding: 8px 24px 8px 10px;
  margin-bottom: 14px;
}
.msg i {
  position: absolute;
  right: 8px;
  top: 4px;
  cursor: pointer;
  font-style: normal;
  font-size: 16px;
}
.field {
  display: flex;
  align-items: center;
  border: 1px solid #bdbdbd;
  height: 40px;
  margin-bottom: 18px;
}
.field .icon {
  width: 38px;
  text-align: center;
  border-right: 1px solid #bdbdbd;
  background: #f5f5f5;
  height: 100%;
  display: grid;
  place-items: center;
}
.field input {
  flex: 1;
  border: 0;
  outline: none;
  height: 100%;
  padding: 0 12px;
  font-size: 14px;
  color: #333;
  background: #fff;
}
.extra {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  margin-bottom: 18px;
}
.extra a {
  color: #666;
}
.extra a:hover {
  color: var(--theme-primary, #e1251b);
}
.login-btn {
  width: 100%;
  height: 40px;
  border: 0;
  background: var(--theme-primary, #e1251b);
  color: #fff;
  font-size: 18px;
  letter-spacing: 6px;
  cursor: pointer;
}
.login-btn:hover {
  filter: brightness(1.05);
}
.login-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}
.links {
  margin-top: 16px;
  display: flex;
  justify-content: space-between;
  font-size: 12px;
}
.links a {
  color: #666;
}
.links a:hover {
  color: var(--theme-primary, #e1251b);
}
.demo-tips {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed #eee;
  font-size: 12px;
  color: #999;
  line-height: 1.7;
}

.jd-footer {
  padding: 28px 16px 40px;
  text-align: center;
  font-size: 12px;
  color: #999;
  line-height: 2;
  background: #fff;
}
.copy {
  margin-top: 6px;
}

.promo-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  display: grid;
  place-items: center;
  z-index: 1000;
  cursor: pointer;
}
.promo-dialog {
  width: min(420px, 88vw);
  background: linear-gradient(180deg, #fff7f5 0%, #fff 45%);
  border-radius: 12px;
  padding: 28px 24px 20px;
  position: relative;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
  cursor: default;
  border: 1px solid #ffd2cd;
}
.close-btn {
  position: absolute;
  right: 10px;
  top: 6px;
  border: 0;
  background: transparent;
  font-size: 28px;
  color: #999;
  cursor: pointer;
  line-height: 1;
}
.close-btn:hover {
  color: var(--theme-primary, #e1251b);
}
.promo-badge {
  display: inline-block;
  background: var(--theme-primary, #e1251b);
  color: #fff;
  font-size: 12px;
  padding: 3px 10px;
  border-radius: 999px;
  margin-bottom: 10px;
}
.promo-dialog h3 {
  margin: 0 0 10px;
  color: #333;
  font-size: 22px;
}
.promo-dialog p {
  margin: 0 0 10px;
  color: #666;
  line-height: 1.6;
  font-size: 14px;
}
.promo-dialog ul {
  margin: 0 0 18px;
  padding-left: 18px;
  color: #666;
  line-height: 1.9;
  font-size: 13px;
}
.promo-cta {
  width: 100%;
  height: 40px;
  border: 0;
  border-radius: 4px;
  background: var(--theme-primary, #e1251b);
  color: #fff;
  font-size: 16px;
  cursor: pointer;
}
.promo-hint {
  margin-top: 10px;
  text-align: center;
  font-size: 12px;
  color: #999;
}

@media (max-width: 900px) {
  .banner-inner {
    flex-direction: column;
    align-items: stretch;
  }
  .banner-copy h2 {
    font-size: 24px;
  }
  .login-box {
    width: 100%;
  }
  .welcome {
    display: none;
  }
}
</style>
