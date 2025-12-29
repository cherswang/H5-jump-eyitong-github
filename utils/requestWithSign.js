//requestWithSign
import md5 from './md5-wrapper.js';

// 签名相关配置
// const APP_ID = 'H5';
// const APP_SECRET = '3NmAQERv&3VAEeYqXiBai';
// const NONCE = '100002';

const APP_ID = '1';
const APP_SECRET = 'uKHdsdsarrwv%eYtXiBai';
const NONCE = '100002';

/**
 * 生成签名
 * @returns {Object} 包含签名参数的 header 对象
 */
function generateSignature() {
  const timestamp = Date.now();
  const signStr = `appId=${APP_ID}&nonce=${NONCE}&timestamp=${timestamp}&secret=${APP_SECRET}`;
  const sign = md5(signStr);
  
  return {
    appId: APP_ID,
    timestamp,
    nonce: NONCE,
    sign,
    // signStr, // 调试用，正式环境可以去掉
  };
}

/**
 * 带签名的请求封装
 * @param {string} url - 接口地址
 * @param {string} method - 请求方法 GET/POST/PUT/DELETE
 * @param {Object} data - 请求参数
 * @param {Object} customHeader - 自定义请求头
 * @param {boolean} hideLoading - 是否隐藏加载提示
 * @param {boolean} hideError - 是否隐藏错误提示
 * @param {string} contentType - 内容类型，默认 application/x-www-form-urlencoded
 * @returns {Promise}
 */
export function signRequest(url, method, data = {}, customHeader = {}, 
  hideLoading = false, hideError = false, contentType = 'application/x-www-form-urlencoded') {
  
  return new Promise((resolve, reject) => {
    // 获取全局配置
    const app = getApp();
    let baseUrl = '';
    
    if (app && app.globalData) {
      // 根据环境获取 baseUrl
      baseUrl = app.globalData.baseUrl || '';
    }
    
    // 处理完整 URL
    let requestUrl = url;
    if (url.indexOf('http') === -1) {
      requestUrl = `${baseUrl}${url}`;
    }
    
    // 显示加载提示
    if (!hideLoading) {
      uni.showLoading({
        title: '加载中...',
        mask: true
      });
    }
    
    // 获取 token
    const token = uni.getStorageSync('token') || '';
    
    // 生成签名 header
    const signatureHeaders = generateSignature();
    
    // 合并请求头
    const headers = {
      'TokenType': '2',
      'token': token,
      'Authorization': token,
      'content-type': contentType,
      ...signatureHeaders,
      ...customHeader
    };
    
    console.log(`[signRequest] ${method} ${requestUrl}`, {
      data,
      headers: { ...headers, sign: '[HIDDEN]' } // 隐藏签名值
    });
    
    // 发起请求
    uni.request({
      url: requestUrl,
      method: method.toUpperCase(),
      data,
      header: headers,
      success: (res) => {
        // 统一隐藏 loading
        if (!hideLoading) {
          uni.hideLoading();
        }
        
        console.log(`[signRequest Response] ${url}`, res.data);
        
        // 判断请求成功
        if (res.statusCode === 200) {
          const responseData = res.data;
          
          // 根据业务码判断
          if (responseData.code === "0001" || responseData.code === "200") {
            resolve(responseData);
          } else {
            // 业务错误
            if (!hideError) {
              uni.showToast({
                title: `错误: ${responseData.msg || '未知错误'}`,
                icon: 'none',
                duration: 2000
              });
            }
            reject(responseData);
          }
        } else {
          // HTTP 错误
          if (!hideError) {
            uni.showToast({
              title: `请求失败 (${res.statusCode})`,
              icon: 'none',
              duration: 2000
            });
          }
          reject(new Error(`HTTP ${res.statusCode}`));
        }
      },
      fail: (err) => {
        // 统一隐藏 loading
        if (!hideLoading) {
          uni.hideLoading();
        }
        
        console.error(`[signRequest Fail] ${url}`, err);
        
        if (!hideError) {
          uni.showToast({
            title: '网络错误，请检查网络连接',
            icon: 'none',
            duration: 2000
          });
        }
        reject(new Error('网络请求失败'));
      },
      complete: () => {
        // 如果需要确保隐藏，可以在这里再次隐藏
        // 但 uni.request 的 success/fail 中已经处理了
      }
    });
  });
}

/**
 * GET 请求
 */
export function signGet(url, data = {}, header = {}, hideLoading = false, hideError = false) {
  return signRequest(url, 'GET', data, header, hideLoading, hideError);
}

/**
 * POST 请求
 */
export function signPost(url, data = {}, header = {}, hideLoading = false, hideError = false, 
  contentType = 'application/x-www-form-urlencoded') {
  return signRequest(url, 'POST', data, header, hideLoading, hideError, contentType);
}

/**
 * PUT 请求
 */
export function signPut(url, data = {}, header = {}, hideLoading = false, hideError = false) {
  return signRequest(url, 'PUT', data, header, hideLoading, hideError);
}

/**
 * DELETE 请求
 */
export function signDelete(url, data = {}, header = {}, hideLoading = false, hideError = false) {
  return signRequest(url, 'DELETE', data, header, hideLoading, hideError);
}

// 默认导出
export default {
  request: signRequest,
  get: signGet,
  post: signPost,
  put: signPut,
  delete: signDelete,
  generateSignature
};