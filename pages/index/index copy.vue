<template>
  <view class="container">
    <!-- 基本信息展示区域 -->
    <view class="info-card">
      <text class="title">订单支付</text>
      <text class="order-no">订单号：{{ orderInfo.orderNo }}</text>
      <text class="amount">支付金额：¥{{ orderInfo.amount }}</text>
      <text class="desc">{{ orderInfo.description }}</text>
    </view>

	<view class="choice-paytype">
		<text class="choice-paytype-title">选择支付方式</text>
	</view>
    <!-- 支付平台选择按钮 -->
    <view class="button-group">
      <button class="btn wechat-btn" @click="navigateToWeapp">去微信支付</button>
      <button class="btn alipay-btn" @click="navigateToAlipay">去支付宝支付</button>
    </view>

    <!-- 提示信息 -->
    <text class="tip">请根据您使用的App选择对应的支付方式</text>
  </view>
</template>

<script>
export default {
  data() {
    return {
      // 页面信息，实际应由URL参数传入
      orderInfo: {
        orderNo: '202512140001',
        amount: '88.00',
        description: '请选择支付方式完成订单'
      }
    }
  },
  onLoad(options) {
    // 建议从URL参数中获取订单信息，例如App跳转时携带
    // if (options.orderNo) {
    //   this.orderInfo.orderNo = options.orderNo;
    // }
    // if (options.amount) {
    //   this.orderInfo.amount = options.amount;
    // }
    console.log('页面参数:', options);
  },
  methods: {
    // 跳转到微信小程序
    navigateToWeapp() {
      this.navigateToMiniProgram('weixin');
    },
    // 跳转到支付宝小程序
    navigateToAlipay() {
      this.navigateToMiniProgram('alipay');
    },

    /**
     * 统一跳转方法
     * @param {String} platform - 平台标识: 'weixin' 或 'alipay'
     */
    navigateToMiniProgram(platform) {
      // 这里是关键：需要根据不同的平台，使用不同的方式打开小程序
      // 注意：H5页面直接打开小程序有严格限制，通常需要特定的URL Scheme或开放平台绑定。
      // 以下为逻辑示意，实际参数需要你根据小程序配置获取。

      let schemeUrl = '';
      const appId = '你的小程序AppID'; // 需替换
      const pagePath = 'pages/pay/index'; // 需替换为你的小程序支付页面路径
      const orderParams = `orderNo=${this.orderInfo.orderNo}&amount=${this.orderInfo.amount}`;

      if (platform === 'weixin') {
        // 微信环境：尝试使用微信开放标签（需微信内浏览器）或URL Scheme（需客户端App已安装）
        // 方案一：在微信内浏览器，使用官方开放标签（需后端参与签名）
        // 方案二：使用 URL Scheme (如：weixin://dl/business/?ticket=xxx)
        schemeUrl = `weixin://dl/business/?appId=${appId}&path=${encodeURIComponent(pagePath)}?${orderParams}`;
        this.openUrl(schemeUrl);
        
      } else if (platform === 'alipay') {
        // 支付宝环境：使用支付宝URL Scheme
        // 格式参考：alipays://platformapi/startapp?appId=xxx&page=xxx&query=xxx
        schemeUrl = `alipays://platformapi/startapp?appId=${appId}&page=${encodeURIComponent(pagePath)}&query=${encodeURIComponent(orderParams)}`;
        this.openUrl(schemeUrl);
      }
    },

    /**
     * 尝试打开一个URL，如果失败则给出提示
     * @param {String} url - 要打开的URL
     */
    openUrl(url) {
      // 在H5环境中，使用 window.location.href 尝试跳转
      const a = document.createElement('a');
      a.href = url;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      // 设置一个超时，如果一段时间后还在当前页，可能是未安装App或Scheme无效
      setTimeout(() => {
        // 这里可以添加一个降级处理，例如引导用户下载App或提示
        uni.showModal({
          title: '提示',
          content: `跳转失败，请确保已安装对应的支付App，或返回重试。`,
          showCancel: false
        });
      }, 2000);
    }
  }
}
</script>

<style scoped>
.container {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40rpx;
  min-height: 100vh;
  background-color: #f5f5f5;
}
.info-card {
  background-color: #ffffff;
  width: 100%;
  padding: 40rpx;
  border-radius: 20rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.08);
  margin-bottom: 60rpx;
}
.title {
  font-size: 48rpx;
  font-weight: bold;
  color: #333;
  display: block;
  margin-bottom: 30rpx;
  text-align: center;
}
.order-no, .amount, .desc {
  font-size: 32rpx;
  color: #666;
  display: block;
  margin-bottom: 20rpx;
  line-height: 1.6;
}
.choice-paytype{
	width: 100%;
	display: flex;
	flex-direction: row;
	justify-content: flex-start;
	margin-bottom: 10px;
	background-color: #1677ff;
}
.choice-paytype-title{
	width: 96px;
	height: 24px;
	font-family: Source Han Sans CN, Source Han Sans CN;
	font-weight: 500;
	font-size: 16px;
	color: #333333;
	text-align: left;
	font-style: normal;
	text-transform: none;
}
.button-group {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 30rpx;
}
.btn {
  width: 100%;
  height: 100rpx;
  border-radius: 50rpx;
  font-size: 36rpx;
  font-weight: 500;
  border: none;
  color: #fff;
}
.wechat-btn {
  background: linear-gradient(135deg, #09bb07, #09bb07);
}
.alipay-btn {
  background: linear-gradient(135deg, #1677ff, #1677ff);
}
.tip {
  font-size: 28rpx;
  color: #999;
  margin-top: 60rpx;
  text-align: center;
}
</style>