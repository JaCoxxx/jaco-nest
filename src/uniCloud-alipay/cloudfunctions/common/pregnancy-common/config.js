'use strict'
const process = require('node:process')

/**
 * 微信与订阅消息配置。
 * 注意：secret 属于敏感信息，请勿提交真实值到仓库；
 * 部署时可在 uniCloud 控制台改用环境变量或 uni-config-center 注入。
 */
module.exports = {
  appid: process.env.WX_APPID || '',
  secret: process.env.WX_SECRET || '',
  templateId: process.env.WX_TEMPLATE_ID || 'fz2_eNKDPbGCz8nfCWQyl33kwU1eZWbdyh27roOxcRw',
  // 点击通知后进入的小程序页面
  page: 'subpackages/pregnancy/index',
  // developer 开发版 / trial 体验版 / formal 正式版
  miniprogramState: process.env.WX_MP_STATE || 'formal',
  /**
   * 模板字段映射：键为模板里的字段名，值为内容来源。
   * 请按你申请到的模板调整键名；可用来源：stage（日程主题）、date（时间）、tip（备注）。
   * 注意微信限制：thing 类字段最长 20 字，超出会被截断。
   */
  fieldMap: {
    thing1: 'stage',
    time3: 'date',
    thing5: 'tip',
  },
}
