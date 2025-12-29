<template>
  <view class="container">
    <!-- 轻量信息展示区 -->
    <view class="info-card" v-if="hasValidParams">
      <view class="info-header">
        <text class="top-info-title">基础信息</text>
      </view>
      <view class="info-content">
        <text class="param-item"
          >订单号：{{ reqParams.orderId || "未提供" }}</text
        >
        <text class="param-item"
          >处方编号：{{ reqParams.cfbh || "未提供" }}</text
        >
        <text class="param-item"
          >处方金额：{{ prescriptionInfo.cfje || "未提供" }}</text
        >
        <text class="param-item"
          >医院名称：{{ prescriptionInfo.hospitalName || "未提供" }}</text
        >
        <text class="param-item"
          >开方日期：{{ prescriptionInfo.kfrq || "未提供" }}</text
        >
        <text class="param-item"
          >诊断名称：{{ prescriptionInfo.zdmc || "未提供" }}</text
        >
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
      <button class="btn wechat-btn" @click="handleJump('weixin')">
        <image
          src="/static/images/wxpay.png"
          mode="widthFix"
          class="btn-icon"
        />
        去微信支付
      </button>
      <button class="btn alipay-btn" @click="handleJump('alipay')">
        <image
          src="/static/images/alipay.png"
          mode="widthFix"
          class="btn-icon"
        />
        去支付宝支付
      </button>
    </view>

    <!-- 环境提示 -->
    <view class="env-tip" v-if="showEnvTip">
      <text
        >检测到您正在{{
          currentEnv
        }}中打开，点击上方按钮将尝试跳转至对应小程序。</text
      >
    </view>

    <!-- 降级提示 -->
    <view class="fallback-guide" v-if="showFallback">
      <text class="fallback-title">跳转失败提示</text>
      <text class="fallback-text">未能成功跳转，您可以：</text>
      <!-- 动态显示步骤 -->
      <text
        class="fallback-text"
        v-for="(step, index) in fallbackSteps"
        :key="index"
        >{{ step }}</text
      >
      <image :src="qrcodeUrl" mode="widthFix" class="qrcode"></image>
      <!-- 新增：复制链接按钮 -->
      <view v-if="pageUrlToCopy" class="copy-section">
        <button class="copy-btn" @click="copyPageUrl">复制本页链接</button>
        <text class="copy-tip" v-if="copySuccess">链接已复制到剪贴板！</text>
      </view>

      <text class="fallback-text">或扫描下方二维码：</text>
      <image
        :src="qrcodeUrl"
        mode="widthFix"
        class="qrcode"
        v-if="qrcodeUrl"
      ></image>
    </view>
    <view class="">
      <view class=""> 沪ICP备20023865号-1 </view>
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
      currentEnv: "未知环境",
      showEnvTip: false,
      showFallback: false,
      targetPlatform: "",
      qrcodeUrl: "",
      // 各平台小程序配置
      miniProgramConfig: {
        weixin: {
          appId: "wx937860c4e250c86b", //'你的微信小程序AppID',
          path: "/pages/peisong/peisongInfo",
          schemePrefix: "weixin://dl/business/?appid=",
        },
        alipay: {
          appId: "2021006113685052", //'你的支付宝小程序AppID',
          path: "pages/peisong/peisongInfo",
          schemePrefix: "alipays://platformapi/startapp?appId=",
        },
      },
      fallbackSteps: [],
      pageUrlToCopy: "",
      copySuccess: false,
      prescriptionInfo: {}, // 处方详情信息
    };
  },
  computed: {
    // 检查是否有有效参数
    hasValidParams() {
      return (
        this.reqParams.orderId || this.reqParams.memberId || this.reqParams.cfbh
      );
    },
  },
  onLoad(options) {
    // 步骤1: 接收从App传递的所有参数
    let tempOptions = {
      appid: "021",
      cfbh: "CF2274779",
      orderid: "2c9ad0079a76ee76019a7708eb6f0006", // '2c918cfc71ac2ed90171b41ce2350036'
    };
    // this.parseAndValidateParams(options);
    this.parseAndValidateParams(tempOptions);

    // 步骤2: 检测当前浏览器环境
    this.detectEnvironment();

    // this.getDistrict() //获取地区信息
    // this.getInvoiceType();
    this.getChufangInfo(tempOptions); //获取处方详情
    this.getWxUrlLink(tempOptions); //获取微信urllink
    this.getAliScheme(tempOptions); //获取支付宝scheme
  },
  methods: {
    // 解析并验证参数
    parseAndValidateParams(options) {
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

    // 环境检测
    detectEnvironment() {
      const ua = navigator.userAgent.toLowerCase();
      if (ua.includes("micromessenger")) {
        this.currentEnv = "微信";
        this.showEnvTip = true;
      } else if (ua.includes("alipayclient")) {
        this.currentEnv = "支付宝";
        this.showEnvTip = true;
      }
    },

    // 修正后的Scheme生成函数
    generateWechatSchemeUrl(config, queryParams = "", envVersion = "release") {
      // 1. 验证path是否包含query
      let purePath = config.path;
      if (purePath.includes("?")) {
        console.error("PATH参数不能包含query，请分离path和query");
        const [pathPart, queryPart] = purePath.split("?");
        purePath = pathPart;
        if (queryPart && !queryParams) {
          queryParams = queryPart;
        }
      }

      // 2. 构建基础URL
      let schemeUrl = `${config.schemePrefix}${config.appId}`;

      // 3. 添加path参数（不编码，先尝试）
      schemeUrl += `&path=${purePath}`;

      // 4. 添加query参数（必须编码）
      if (queryParams) {
        const encodedQuery = encodeURIComponent(queryParams);
        schemeUrl += `&query=${encodedQuery}`;
      }

      // 5. 添加env_version参数
      schemeUrl += `&env_version=${envVersion}`;

      console.log("生成的Scheme:", schemeUrl);
      return schemeUrl;
    },

    // 处理跳转
    handleJump(platform) {
      this.targetPlatform = platform === "weixin" ? "微信" : "支付宝";
      this.showFallback = false;

      const config = this.miniProgramConfig[platform];
      if (!config || !this.hasValidParams) {
        uni.showToast({
          title: "配置错误或参数无效",
          icon: "none",
        });
        return;
      }

      // ---------- 关键修改：跳转前进行环境判断 ----------
      const ua = navigator.userAgent.toLowerCase();
      const isInWeixin = ua.includes("micromessenger");

      if (platform === "weixin" && isInWeixin) {
        // 场景：在微信内打开H5，却想跳转小程序（您当前代码的问题场景）
        uni.showModal({
          title: "跳转提示",
          content:
            "当前页面已在微信内。如需跳转小程序，请点击右上角，选择“在浏览器中打开”此页面，然后重新点击支付按钮。",
          showCancel: false,
          confirmText: "知道了",
        });
        return; // 直接返回，不执行后面的Scheme跳转
      }

      // ---------- 以下为原有跳转逻辑（主要适用于外部浏览器） ----------
      const queryParams = this.buildQueryParams();
      let schemeUrl = "";

      if (platform === "weixin") {
        // 使用您已写好的generateWechatSchemeUrl函数
        // schemeUrl = this.generateWechatSchemeUrl(
        //   config,
        //   queryParams,
        //   "release"
        // );
		schemeUrl = `https://wxaurl.cn/01h4x2oIitd`
      } else if (platform === "alipay") {
        // schemeUrl = `alipays://platformapi/startapp?appId=${
        //   config.appId
        // }&page=${encodeURIComponent(config.path)}&query=${encodeURIComponent(
        //   queryParams
        // )}`;
		schemeUrl = `https://ds.alipay.com/?scheme=alipays://platformapi/startapp%3FappId=2021006113685052&page=/pages/peisong/peisongInfo&query=OUT_HIS_PRE_KEY_2001188764050923520`;
		// schemeUrl = `alipays://platformapi/startapp%3FappId=2021006113685052&page=/pages/peisong/peisongInfo&query=OUT_HIS_PRE_KEY_2001188764050923520`
		// schemeUrl = `https://ds.alipay.com/?scheme=`+encodeURIComponent(`alipays://platformapi/startapp?appId=2021006113685052&page=pages/peisong/peisongInfo&query=${encodeURIComponent('scene=OUT_HIS_PRE_KEY_2001188764050923520')}`)
      }

      console.log(`${platform}跳转链接:`, schemeUrl);
	  window.location.href = schemeUrl;
      // this.attemptToOpenScheme(schemeUrl, platform);
    },

    // 构建查询参数字符串
    buildQueryParams() {
      const params = new URLSearchParams();

      // 添加所有有效参数
      Object.keys(this.reqParams).forEach((key) => {
        if (this.reqParams[key]) {
          // 对参数名进行标准化（例如统一使用小写）
          const paramKey = this.normalizeParamKey(key);
          params.append(paramKey, this.reqParams[key]);
        }
      });

      // 添加时间戳防止缓存
      params.append("timestamp", Date.now());

      return params.toString();
    },

    // 参数名标准化
    normalizeParamKey(key) {
      const keyMap = {
        appId: "appid",
        orderId: "orderid",
        memberId: "memberid",
        cfbh: "cfbh",
        sign: "sign",
      };
      return keyMap[key] || key.toLowerCase();
    },

    // 尝试打开Scheme
    attemptToOpenScheme(schemeUrl, platform) {
		window.location.href = schemeUrl;
		return;
      this.logJumpAttempt(platform);

      // 方案1: 创建并触发一个隐藏的<a>标签 (对某些浏览器更有效)
      const link = document.createElement("a");
      link.href = schemeUrl;
      link.style.display = "none";

      // 设置一个更明确的意图，尝试告诉浏览器这是用于打开应用
      if (platform === "weixin") {
        link.setAttribute("data-scheme", "weixin");
      }
      document.body.appendChild(link);

      let isJumped = false;
      const timer = setTimeout(() => {
        if (!isJumped) {
          // 方案1失败，尝试方案2: 直接location.href (作为备用)
          window.location.href = schemeUrl;

          // 设定最终检测计时器
          const finalTimer = setTimeout(() => {
            if (!isJumped) {
              this.handleJumpFailure(platform, link);
            }
          }, 1000);

          // 同样监听页面隐藏
          const handleVisibilityChange = () => {
            if (document.hidden) {
              isJumped = true;
              clearTimeout(finalTimer);
              this.logJumpSuccess(platform);
            }
          };
          document.addEventListener("visibilitychange", handleVisibilityChange);
          setTimeout(
            () =>
              document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
              ),
            1500
          );
        }
      }, 300); // 给A标签点击一点反应时间

      // 触发点击
      link.click();

      // 监听页面是否被隐藏（意味着可能跳转成功）
      const handleVisibilityChange = () => {
        if (document.hidden) {
          isJumped = true;
          clearTimeout(timer);
          this.logJumpSuccess(platform);
        }
      };
      document.addEventListener("visibilitychange", handleVisibilityChange);

      // 清理
      setTimeout(() => {
        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange
        );
        if (link.parentNode) {
          document.body.removeChild(link);
        }
      }, 2000);
    },

    // 新增：跳转失败的统一处理
    handleJumpFailure(platform, linkElement) {
      if (linkElement && linkElement.parentNode) {
        document.body.removeChild(linkElement);
      }

      this.showFallback = true;
      this.targetPlatform = platform === "weixin" ? "微信" : "支付宝";

      // 生成更精准的降级引导
      this.generateFallbackGuide(platform);

      // 显示一个操作性更强的模态框，而非简单提示
      uni.showModal({
        title: "跳转未成功",
        content: `系统未能自动跳转至${this.targetPlatform}。请尝试下方“手动操作”指引。`,
        showCancel: false,
        confirmText: "查看指引",
      });
    },
    generateFallbackGuide(platform) {
      // 清空或初始化二维码URL
      this.qrcodeUrl = "";

      if (platform === "weixin") {
        // 1. 构建当前页面的完整链接（方便用户复制）
        const currentPageUrl = window.location.href;

        // 2. 更新降级提示文案，包含手动步骤
        // (这部分信息需要您渲染到模板中，可以参考下面的模板更新)
        this.fallbackSteps = [
          "1. 点击下方“复制本页链接”按钮。",
          "2. 打开微信，点击顶部搜索框。",
          "3. 粘贴并访问此链接，然后再次点击“去微信支付”。",
          "4. 如果仍不行，请尝试扫描小程序码直接进入。",
        ];
        this.pageUrlToCopy = currentPageUrl;

        // 3. (可选) 这里可以调用您的后端接口，获取带参数的小程序二维码图片URL
        // this.fetchMiniProgramQrCode(this.reqParams);
      } else {
        // 支付宝的降级指引...
      }
    },
    // 记录跳转尝试
    logJumpAttempt(platform) {
      console.log(`尝试跳转到${platform}小程序，参数:`, this.reqParams);
      // 这里可以发送日志到后端
    },

    // 记录跳转成功
    logJumpSuccess(platform) {
      console.log(`成功跳转到${platform}小程序`);
      // 这里可以发送成功日志到后端
    },

    // 生成降级引导
    generateFallbackGuide(platform) {
      // 根据平台生成不同的小程序名称
      const appName =
        platform === "weixin" ? "微信小程序名称" : "支付宝小程序名称";

      // 可以调用接口获取带参数的小程序码
      // this.fetchMiniProgramQrCode(this.reqParams, platform);
    },
    copyPageUrl() {
      uni.setClipboardData({
        data: this.pageUrlToCopy,
        success: () => {
          this.copySuccess = true;
          uni.showToast({
            title: "链接已复制",
          });
          // 2秒后重置状态
          setTimeout(() => (this.copySuccess = false), 2000);
        },
      });
    },
    getDistrict(options) {
      // 显示加载
      uni.showLoading({
        title: "加载中...",
      });

      let params = {
        parent_id: 0,
      };
      console.log("获取地区的参数", params);
      requestWithSign
        .post("/common/getDistrictListByParentId", params)
        .then((res) => {
          if (res.data) {
            console.log("获取地区成功", res.data);
          } else {
            throw new Error(res.data.message || res.data.msg || "获取地区失败");
          }
        })
        .catch((err) => {
          console.log("获取地区失败", err);
        });
    },
    getInvoiceType() {
      // /common/prescribe-invoice/type
      // 显示加载
      uni.showLoading({
        title: "加载中...",
      });
      requestWithSign
        .get("/common/prescribe-invoice/type")
        .then((res) => {
          if (res.data) {
            console.log("获取处方发票类型成功", res.data);
          } else {
            throw new Error(
              res.data.message || res.data.msg || "获取处方发票类型失败"
            );
          }
        })
        .catch((err) => {
          console.log("获取处方发票类型失败", err);
        });
    },
    // 查询处方详情信息
    getChufangInfo(options) {
      // 显示加载
      uni.showLoading({
        title: "加载中...",
      });

      let params = {
        appid: options?.appid || options?.appId || options?.appID || "",
        cfbh: options?.cfbh || "",
      };
      console.log("获取处方详情信息的参数", params);
      requestWithSign
        .get("/h5/prescribe/info", params)
        .then((res) => {
          if (res.data) {
            this.prescriptionInfo = res.data;
            console.log("获取处方详情信息成功", res.data);
          } else {
            throw new Error(
              res.data.message || res.data.msg || "获取处方详情信息失败"
            );
          }
        })
        .catch((err) => {
          console.log("获取处方详情信息失败", err);
        });
    },
    // H5跳转微信URLLink
    getWxUrlLink(options) {
      // 显示加载
      uni.showLoading({
        title: "加载中...",
      });

      let params = {
        appid: options?.appid || options?.appId || options?.appID || "",
        cfbh: options?.cfbh || "",
        memberId: options.memberId ? options.memberId : "", //使用传参中带入的memberid，不能使用登录返回的memberid，这两个代表不同的意义
        orderId: options?.orderid || options?.orderId || options?.OrderId || "",
        sign: options.sign ? options.sign : "",
        jumpPage: "/pages/peisong/peisongInfo",
      };
      console.log("获取wxUrlLink的参数", params);
      requestWithSign
        .get("/h5/jump/wx/url-link", params)
        .then((res) => {
          if (res.data) {
            console.log("获取wxUrlLink成功", res.data);
          } else {
            throw new Error(
              res.data.message || res.data.msg || "获取wxUrlLink失败"
            );
          }
        })
        .catch((err) => {
          console.log("获取wxUrlLink失败", err);
        });
    },
    // H5跳转支付宝Scheme
    getAliScheme(options) {
      // 显示加载
      uni.showLoading({
        title: "加载中...",
      });

      let params = {
        appid: options?.appid || options?.appId || options?.appID || "",
        cfbh: options?.cfbh || "",
        memberId: options.memberId ? options.memberId : "", //使用传参中带入的memberid，不能使用登录返回的memberid，这两个代表不同的意义
        orderId: options?.orderid || options?.orderId || options?.OrderId || "",
        sign: options.sign ? options.sign : "",
        jumpPage: "/pages/peisong/peisongInfo",
      };
      console.log("获取aliScheme的参数", params);
      requestWithSign
        .get("/h5/jump/ali/scheme", params)
        .then((res) => {
          if (res.data) {
            console.log("获取aliScheme成功", res.data);
          } else {
            throw new Error(
              res.data.message || res.data.msg || "获取aliScheme失败"
            );
          }
        })
        .catch((err) => {
          console.log("获取aliScheme失败", err);
        });
    },
  },
};
</script>

<style scoped>
.container {
  padding: 40rpx;
  min-height: 100vh;
  background: #ffffff;
  /* background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%); */
  display: flex;
  flex-direction: column;
  align-items: center;
}

.info-card {
  /* background: #ffffff; */
  background-color: #1890ff;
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
	padding: 20rpx;
  font-weight: 500;
  font-size: 14px;
  color: #333333;
  text-align: left;
  font-style: normal;
  display: block;
  margin-bottom: 30rpx;
  border-left: #13c3d2 solid 2px;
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
  height: 80rpx;
  width: 300rpx;
  border-radius: 50rpx;
  font-size: 33rpx;
  font-weight: 500;
  border: none;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
}

.wechat-btn {
  background: linear-gradient(135deg, #09bb07, #09bb07);
}

.alipay-btn {
  background: linear-gradient(135deg, #1677ff, #1677ff);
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
.btn-icon {
  width: 36rpx;
  height: 36rpx;
  margin-right: 10rpx;
}
</style>
