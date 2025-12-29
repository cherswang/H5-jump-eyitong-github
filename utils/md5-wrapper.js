// utils/md5-wrapper.js
// 导入原始的 md5.js
import './md5.js';

// 从 window 上获取 md5 函数并导出
const md5 = window.md5;

// 导出默认和命名导出
export default md5;
export { md5 };