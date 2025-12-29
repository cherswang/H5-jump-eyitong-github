<template>
	<view class="container">
		<!-- 轻量信息展示区 -->
		<view class="info-card" v-if="hasValidParams">
			<view class="info-header">
				<text class="top-info-title">基础信息</text>
			</view>
			<view class="info-content">
				<text class="param-item">医院名称：{{ prescriptionInfo.hospitalName || "未提供" }}</text>
				<text class="param-item">诊断名称：{{ prescriptionInfo.zdmc || "未提供" }}</text>
				<text class="param-item">开方日期：{{ prescriptionInfo.kfrq || "未提供" }}</text>
				<text class="param-item">处方编号：{{ prescriptionInfo.cfbh || "未提供" }}</text>
				<text class="param-item">处方金额：{{ prescriptionInfo.cfje+'元' || "未提供" }}</text>
				<!-- <text class="param-item">订单号：{{ prescriptionInfo.orderId || "未提供" }}</text> -->
			</view>
		</view>

		<view class="info-card" v-else>
			<text class="title">参数错误</text>
			<text class="tip">未获取到有效的跳转参数，请返回重试。</text>
		</view>

		<view class="choice-paytype">
			<text class="choice-paytype-title">选择支付方式</text>
		</view>
		<!-- 支付平台选择按钮 -->
		<view class="button-group" v-if="hasValidParams">
			<button
				class="btn wechat-btn"
				v-if="showWechatBtn"
				@click="handleJump('weixin')"
				:class="{ 'single-btn': visibleButtonCount === 1 }"
			>
				<image src="/static/images/wxpay.png" mode="widthFix" class="btn-icon" />
				去微信支付
			</button>
			<button
				class="btn alipay-btn"
				v-if="showAlipayBtn"
				@click="handleJump('alipay')"
				:class="{ 'single-btn': visibleButtonCount === 1 }"
			>
				<image src="/static/images/alipay.png" mode="widthFix" class="btn-icon" />
				去支付宝支付
			</button>
		</view>

		<!-- <view class="button-group" v-if="hasValidParams">
			<button class="btn wechat-btn" v-if="showWechatBtn" @click="handleJump('weixin')">
				<image src="/static/images/wxpay.png" mode="widthFix" class="btn-icon" />
				去微信支付
			</button>
			<button class="btn alipay-btn" v-if="showAlipayBtn" @click="handleJump('alipay')">
				<image src="/static/images/alipay.png" mode="widthFix" class="btn-icon" />
				去支付宝支付
			</button>
		</view> -->

		<!-- 底部吸底 -->
		<view class="footer">
			<text style="color:#1890ff;">网站备案：</text>
		<text class="icp-link" @click="openIcpSite" style="color:#1890ff; cursor: pointer;">
			沪ICP备20023865号-1
		</text>
		</view>
	</view>
</template>

<script>
	import requestWithSign from "../../utils/requestWithSign";
	export default {
		data() {
			return {
				// 完整的请求参数对象
				reqParams: {
					appId: "",
					cfbh: "",
					memberId: "",
					orderId: "",
					sign: "",
				},
				prescriptionInfo: {}, // 处方详情信息
				platformTag: "", // 新增：平台标记，微信或支付宝
				jumpUrl: "", // 请求B返回的跳转链接
				jumpUrlReady: false, // 标记跳转链接是否已准备好
				chufangInfoReady: false, // 标记处方详情是否已准备好
				autoJumpTriggered: false, // 标记是否已自动跳转，避免重复跳转
			};
		},
		computed: {
			// 检查是否有有效参数
			hasValidParams() {
				return this.reqParams.appid || this.reqParams.cfbh;
			},
			// 是否显示微信支付按钮
			showWechatBtn() {
				return !this.platformTag || this.platformTag === "weixin";
			},
			// 是否显示支付宝支付按钮
			showAlipayBtn() {
				return !this.platformTag || this.platformTag === "alipay";
			},
			visibleButtonCount() {
				let count = 0;
				if (this.showWechatBtn) count++;
				if (this.showAlipayBtn) count++;
				return count;
			}
		},
		onLoad(options) {
			// 这里用真实传入参数替代tempOptions
			const defaultParams = {
				appid: "021",
				cfbh: "CF2274082",//"CF2274779",
				orderid: "2c9ad00795cb28cd0195cb2aee860000",// "2c9ad0079a76ee76019a7708eb6f0006",
				platformTag: "", // 可能是 "weixin" 或 "alipay"
			};

			const params = Object.assign({}, defaultParams, options || {});

			this.parseAndValidateParams(params);

			// 解析platformTag
			this.platformTag = (params.platformTag || "").toLowerCase();

			// 请求A：获取处方详情（必须请求）
			this.getChufangInfo(params).then(() => {
				this.chufangInfoReady = true;
				this.tryAutoJump();
			});

			// 请求B：根据是否指定平台决定是否立即请求跳转链接
			if (this.platformTag === "weixin" || this.platformTag === "alipay") {
				this.getJumpUrl(params, this.platformTag).then((url) => {
					this.jumpUrl = url;
					this.jumpUrlReady = true;
					this.tryAutoJump();
				});
			}
			// 未指定平台时，不请求跳转链接，等待用户点击按钮触发
		},
		methods: {
			// 解析并验证参数
			parseAndValidateParams(options) {
				console.log("parseAndValidateParams:", options);
				// 按照您提供的参数结构进行解析
				this.reqParams = {
					appId: options.appId || options.appid || "",
					cfbh: options.cfbh || "",
					memberId: options.memberId || "",
					orderId: options.orderid || options.orderId || options.OrderId || "",
					sign: options.sign || "",
				};

				console.log("接收到的参数:", this.reqParams);

				// 基本验证
				if (!this.hasValidParams) {
					uni.showToast({
						title: "缺少必要参数",
						icon: "none",
						duration: 3000,
					});
				}
			},
			// 获取处方详情，返回Promise
			getChufangInfo(options) {
				return new Promise((resolve, reject) => {
					uni.showLoading({
						title: "加载中..."
					});
					let params = {
						appid: options?.appid || options?.appId || options?.appID || "",
						cfbh: options?.cfbh || "",
					};
					requestWithSign
						.get("/h5/prescribe/info", params)
						.then((res) => {
							uni.hideLoading();
							if (res.data) {
								this.prescriptionInfo = res.data;
								resolve(res.data);
							} else {
								reject(new Error("获取处方详情失败"));
							}
						})
						.catch((err) => {
							uni.hideLoading();
							console.error("获取处方详情失败", err);
							reject(err);
						});
				});
			},

			// 获取跳转链接（请求B），返回Promise，参数platform为"weixin"或"alipay"
			getJumpUrl(options, platform) {
				return new Promise((resolve, reject) => {
					uni.showLoading({
						title: "加载中..."
					});
					let params = {
						appid: options?.appid || options?.appId || options?.appID || "",
						cfbh: options?.cfbh || "",
						memberId: options.memberId ? options.memberId : "",
						orderId: options?.orderid || options?.orderId || options?.OrderId || "",
						sign: options.sign ? options.sign : "",
						jumpPage: "/pages/prescribeInvoice/invoiceRecordList",// "/pages/peisong/peisongInfo",
					};

					let apiPath = "";
					if (platform === "weixin") {
						apiPath = "/h5/jump/wx/url-link";
					} else if (platform === "alipay") {
						apiPath = "/h5/jump/ali/scheme";
					} else {
						reject(new Error("未知平台"));
						return;
					}

					requestWithSign
					    .get(apiPath, params)
					    .then((res) => {
					        uni.hideLoading();
					        if (res.data) {
					            if (typeof res.data === 'object' && res.data.data) {
					                resolve(res.data.data);
					            } else if (typeof res.data === 'string') {
					                resolve(res.data);
					            } else {
					                reject(new Error("获取跳转链接失败"));
					            }
					        } else {
					            reject(new Error("获取跳转链接失败"));
					        }
					    })
					    .catch((err) => {
					        uni.hideLoading();
					        console.error("获取跳转链接失败", err);
					        reject(err);
					    });
				});
			},

			// 尝试自动跳转，满足条件则跳转
			tryAutoJump() {
				if (this.autoJumpTriggered) return;

				if (this.jumpUrlReady) {
					// 跳转链接已准备好，优先跳转
					this.autoJumpTriggered = true;
					console.log("跳转链接已准备好，自动跳转:", this.jumpUrl);
					// return;
					window.location.href = this.jumpUrl;
				} else if (this.chufangInfoReady && this.platformTag === "") {
					// 未指定平台，先展示信息，等待用户点击按钮触发跳转
					// 不自动跳转
					console.log("处方详情已准备好，等待用户选择支付平台");
				}
			},

			// 用户点击支付按钮时调用
			handleJump(platform) {
				this.targetPlatform = platform === "weixin" ? "微信" : "支付宝";

				if (!this.hasValidParams) {
					uni.showToast({
						title: "参数无效，无法跳转",
						icon: "none",
					});
					return;
				}

				// 如果之前已经请求过跳转链接，直接跳转
				if (this.jumpUrlReady && this.platformTag === platform) {
					window.location.href = this.jumpUrl;
					return;
				}

				// 否则，发起请求B获取跳转链接
				const options = {
					appid: this.reqParams.appId,
					cfbh: this.reqParams.cfbh,
					memberId: this.reqParams.memberId,
					orderid: this.reqParams.orderId,
					sign: this.reqParams.sign,
				};

				this.getJumpUrl(options, platform)
					.then((url) => {
						this.jumpUrl = url;
						this.jumpUrlReady = true;
						console.log("跳转链接",this.jumpUrl);
						// let schemeUrl = `https://ds.alipay.com/?scheme=`+encodeURIComponent(`alipays://platformapi/startapp?appId=2021006113685052&page=/pages/prescribeInvoice/invoiceRecordList&query=${encodeURIComponent('scene=253D2001335128156200960')}`)
						// console.log("测试跳转链接",schemeUrl);
						// window.location.href = schemeUrl;
						// return;
						window.location.href = url;
					})
					.catch(() => {
						uni.showToast({
							title: "获取跳转链接失败",
							icon: "none",
						});
					});
			},
			openIcpSite() {
				window.open("https://beian.miit.gov.cn/", "_blank");
			},
		},
	};
</script>

<style scoped>
	.container {
		padding: 40rpx;
		padding-bottom: 80rpx;
		/* 留出底部空间 */
		min-height: 100vh;
		background: #ffffff;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.info-card {
		/* background: #ffffff; */
		width: 98%;
		margin: 0 1%;
		border-radius: 24rpx;
		box-shadow: 0 10rpx 30rpx rgba(176, 206, 208, 0.27);
		margin-bottom: 60rpx;
		box-sizing: border-box;
	}

	.info-header {
		background: #d5f8fb;
		border-radius: 8px 8px 0px 0px;
	}

	.top-info-title {
		position: relative;
		padding-left: 20rpx;
		/* 给伪元素留出空间 */
		margin-left: 10rpx;
		/* 左侧留空 */
		font-weight: 500;
		font-size: 30rpx;
		color: #333333;
		text-align: left;
		font-style: normal;
		display: block;
		margin-bottom: 30rpx;
		height: 80rpx;
		line-height: 80rpx;
	}

	.top-info-title::before {
		content: "";
		position: absolute;
		left: 0;
		top: 25%;
		/* 控制竖线起始位置 */
		height: 50%;
		/* 控制竖线长度 */
		width: 3px;
		background-color: #13c3d2;
		border-radius: 1.5px;
	}

	.param-item {
		font-size: 32rpx;
		color: #666;
		display: block;
		margin-bottom: 15rpx;
		text-align: left;
		padding-left: 20rpx;
	}

	.tip {
		font-size: 28rpx;
		color: #999;
		display: block;
		margin-top: 30rpx;
		line-height: 1.6;
	}

	.button-group {
		width: 100%;
		display: flex;
		flex-direction: row;
		gap: 30rpx;
	}

	.btn {
		/* 你已有的样式 */
		height: 80rpx;
		width: 300rpx;
		border-radius: 50rpx;
		font-size: 28rpx;
		/* 适当调小字体 */
		font-weight: 500;
		border: none;
		color: white;
		display: flex;
		align-items: center;
		justify-content: center;
		white-space: nowrap;
		/* 防止换行 */
		overflow: hidden;
		text-overflow: ellipsis;
		/* 超出显示省略号 */
	}

	.wechat-btn {
		background: linear-gradient(135deg, #09bb07, #09bb07);
	}

	.alipay-btn {
		background: linear-gradient(135deg, #1677ff, #1677ff);
	}

	/* 当只有一个按钮时，按钮宽度加倍 */
	.single-btn {
		border-radius: 20rpx !important;
		width: 600rpx !important;
	}
	.env-tip {
		margin-top: 40rpx;
		padding: 20rpx;
		background-color: #e6f7ff;
		border-radius: 12rpx;
		font-size: 24rpx;
		color: #1890ff;
		text-align: center;
	}

	.fallback-guide {
		margin-top: 60rpx;
		padding: 40rpx;
		background-color: #fff2e8;
		border-radius: 20rpx;
		width: 100%;
		box-sizing: border-box;
	}

	.fallback-title {
		font-size: 36rpx;
		color: #fa541c;
		font-weight: bold;
		display: block;
		margin-bottom: 20rpx;
		text-align: center;
	}

	.fallback-text {
		font-size: 28rpx;
		color: #8c8c8c;
		display: block;
		margin-bottom: 10rpx;
		line-height: 1.5;
	}

	.qrcode {
		width: 320rpx;
		height: 320rpx;
		display: block;
		margin: 30rpx auto 0;
	}

	.choice-paytype {
		width: 100%;
		display: flex;
		flex-direction: row;
		justify-content: flex-start;
		margin-bottom: 10px;
	}

	.choice-paytype-title {
		width: auto;
		height: 24px;
		font-family: Source Han Sans CN, Source Han Sans CN;
		font-weight: 500;
		font-size: 30rpx;
		color: #333333;
		text-align: left;
		font-style: normal;
		text-transform: none;
	}

	.btn-icon {
		width: 36rpx;
		height: 36rpx;
		margin-right: 10rpx;
	}

	.footerold {
		position: fixed;
		bottom: 0;
		left: 0;
		width: 100%;
		height: 60rpx;
		line-height: 60rpx;
		background-color: #fff;
		text-align: center;
		box-shadow: 0 -1rpx 5rpx rgba(0, 0, 0, 0.1);
		z-index: 1000;
	}

	.footer {
		position: fixed;
		bottom: 0;
		left: 0;
		width: 100%;
		height: 60rpx;
		font-size: 20rpx;
		/* 你可以根据需要调整高度 */
		line-height: 60rpx;
		/* 让文字垂直居中 */
		background-color: #fff;
		/* 背景色，避免遮挡内容 */
		text-align: center;
		box-shadow: 0 -1rpx 5rpx rgba(0, 0, 0, 0.1);
		/* 轻微阴影，分隔内容 */
		z-index: 1000;
		/* 保证在最上层 */
	}
</style>