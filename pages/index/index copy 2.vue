<template>
  <view class="redirect-container">
    <!-- 状态1: 加载中 -->
    <view v-if="pageStatus === 'loading'" class="status-container">
      <uni-loading></uni-loading>
      <text class="tip-text">正在加载，请稍候...</text>
    </view>

    <!-- 状态2: 选择平台（仅当未指定平台时显示） -->
    <view v-if="pageStatus === 'choosePlatform' && prescriptionInfo" class="status-container">
      <view class="prescription-card">
        <text class="title">处方详情</text>
        <!-- 根据实际数据结构展示 -->
        <text class="info-item">处方号：{{ prescriptionInfo.prescriptionNo }}</text>
        <text class="info-item">患者：{{ prescriptionInfo.patientName }}</text>
        <text class="info-item">医生：{{ prescriptionInfo.doctorName }}</text>
        <!-- ... 其他信息 -->
      </view>
      <text class="tip-text">请选择打开方式</text>
      <view class="platform-buttons">
        <button class="platform-btn wechat-btn" @tap="choosePlatform('wechat')">
          <image src="/static/wechat-logo.png" mode="aspectFit"></image>
          <text>在微信中打开</text>
        </button>
        <button class="platform-btn alipay-btn" @tap="choosePlatform('alipay')">
          <image src="/static/alipay-logo.png" mode="aspectFit"></image>
          <text>在支付宝中打开</text>
        </button>
      </view>
    </view>

    <!-- 状态3: 展示信息并等待跳转（已知平台） -->
    <view v-if="pageStatus === 'showInfoAndWait' && prescriptionInfo" class="status-container">
      <view class="prescription-card">
        <text class="title">处方详情</text>
        <text class="info-item">处方号：{{ prescriptionInfo.prescriptionNo }}</text>
        <!-- ... 其他信息 -->
      </view>
      <text class="tip-text">正在准备跳转至{{ targetPlatform === 'wechat' ? '微信' : '支付宝' }}小程序...</text>
      <uni-loading></uni-loading>
    </view>

    <!-- 状态4: 跳转失败 -->
    <view v-if="pageStatus === 'error'" class="status-container">
      <uni-icons type="info" size="60" color="#faad14"></uni-icons>
      <text class="error-text">{{ errorMessage }}</text>
      <button class="retry-btn" @tap="initPage">重试</button>
    </view>
  </view>
</template>
<script>
	import requestWithSign from '../../utils/requestWithSign';
export default {
  data() {
    return {
      pageStatus: 'loading', // 'loading' | 'choosePlatform' | 'showInfoAndWait' | 'error'
      prescriptionInfo: null,
      targetPlatform: null, // 'wechat' | 'alipay' | null
      jumpUrl: null,
      errorMessage: '',
      // 从URL参数中获取
      prescriptionNo: '',
      hospitalId: '',
      platformFromParam: null, // 初始参数中的平台
      // 计时器（用于最短停留时间）
      minDisplayTimer: null,
      isMinDisplayTimeMet: false
    }
  },
  onLoad(options) {
	  this.getTextInfoByHospitalcode(), //请求文案
    // 1. 解析URL参数
    this.prescriptionNo = options.prescriptionNo || '';
    this.hospitalId = options.hospitalId || '';
    this.platformFromParam = options.platform || ''; // 'wechat' 或 'alipay'

    if (!this.prescriptionNo || !this.hospitalId) {
      // this.pageStatus = 'error';
      this.errorMessage = '参数缺失，无法继续';
      return;
    }

    // 2. 初始化页面流程
    // this.initPage();
  },
  methods: {
    async initPage() {
      this.pageStatus = 'loading';
      this.prescriptionInfo = null;
      this.jumpUrl = null;
      this.isMinDisplayTimeMet = false;

      // 重置最短停留时间计时器（如果需要）
      if (this.minDisplayTimer) clearTimeout(this.minDisplayTimer);
      this.minDisplayTimer = setTimeout(() => {
        this.isMinDisplayTimeMet = true;
        this.tryJumpIfReady();
      }, 3000); // 假设产品要求最短展示3秒

      // 情况A: 已知目标平台
      if (this.platformFromParam) {
        this.targetPlatform = this.platformFromParam;
        this.pageStatus = 'showInfoAndWait';
        // 并行发起请求A和请求B
        Promise.allSettled([
		  this.fetchPrescriptionInfo(), // 请求A
          this.fetchJumpUrl() // 请求B
        ]).then(results => {
          // 结果处理已在各自的方法中通过 tryJumpIfReady 触发
        });
      } else {
        // 情况B: 未知平台，只获取处方信息
        this.pageStatus = 'loading';
        try {
          await this.fetchPrescriptionInfo();
          this.pageStatus = 'choosePlatform';
        } catch (e) {
          this.handleError('获取处方信息失败');
        }
      }
    },
    async fetchPrescriptionInfo() {
      try {
        const res = await uni.request({
          url: '/api/prescription/detail',
          method: 'GET',
          data: {
            prescriptionNo: this.prescriptionNo,
            hospitalId: this.hospitalId
          }
        });
        if (res.data.code === 0) {
          this.prescriptionInfo = res.data.data;
          // 如果当前是已知平台状态，检查是否可以跳转
          if (this.targetPlatform) {
            this.tryJumpIfReady();
          }
        } else {
          throw new Error(res.data.message);
        }
      } catch (e) {
        this.handleError('请求处方信息异常');
      }
    },
    async fetchJumpUrl(platform = this.targetPlatform) {
      if (!platform) return;
      try {
        const res = await uni.request({
          url: getApp().globalData.baseUrl+'/api/redirect/generate-url', // 使用统一接口方案
          method: 'POST',
          data: {
            prescriptionNo: this.prescriptionNo,
            hospitalId: this.hospitalId,
            platform: platform
          }
        });
        if (res.data.code === 0 && res.data.data.url) {
          this.jumpUrl = res.data.data.url;
          this.tryJumpIfReady();
        } else {
          throw new Error(res.data.message || '生成链接失败');
        }
      } catch (e) {
        this.handleError('获取跳转链接失败');
      }
    },
    // 用户手动选择平台
    choosePlatform(platform) {
      this.targetPlatform = platform;
      this.pageStatus = 'showInfoAndWait';
      this.fetchJumpUrl(platform);
    },
    // 核心跳转检查函数
    tryJumpIfReady() {
      // 跳转条件：1. 有跳转链接 2. 处方信息已加载或无需等待 3. 最短展示时间已满足（如果要求）
      const canJump = this.jumpUrl &&
                     (this.prescriptionInfo || !this.platformFromParam) &&
                     (this.isMinDisplayTimeMet || !this.minDisplayTimer); // 如果有计时器，则检查是否到期

      if (canJump) {
        this.doJump();
      }
    },
    // 执行跳转
    doJump() {
      // #ifdef H5
      // 在H5环境中，使用 window.location.href 进行重定向
      if (this.jumpUrl) {
        console.log('准备跳转至:', this.jumpUrl);
        // 可以添加一个短暂延迟，让用户看到“正在跳转”提示
        setTimeout(() => {
          window.location.href = this.jumpUrl;
        }, 500);
      }
      // #endif

      // #ifdef MP-WEIXIN || MP-ALIPAY
      // 如果这个UniApp项目本身是小程序，且需要从小程序页跳转到另一个小程序（复杂场景）
      // 这里需要调用对应小程序平台的跳转API（如 wx.navigateToMiniProgram）
      // 但您的场景是H5跳小程序，所以此代码块通常不会执行。
      console.warn('当前环境不是H5，跳转逻辑可能需要调整');
      // #endif
    },
    handleError(msg) {
      this.pageStatus = 'error';
      this.errorMessage = msg;
    },
	async getTextInfoByHospitalcode(options) {
	  // 显示加载
	  uni.showLoading({ title: '加载中...' });
	  
	  let params =  {
	    hospitalCode: options?.appId || options?.appid || "021",
	    sceneId: '',
	  }
	  console.log("获取文案的参数",params);
	  requestWithSign.get('/wx/text/view/info',params).then(res=>{
		  if (res.data) {
			console.log("获取文案成功",res.data);
		  } else {
			throw new Error(res.data.message || res.data.msg || '获取文案失败');
		  }
	  }).catch(err=>{
		  console.log("获取文案失败",err);
	  });
	}
  },
  onUnload() {
    // 清理计时器
    if (this.minDisplayTimer) clearTimeout(this.minDisplayTimer);
  }
}
</script>
