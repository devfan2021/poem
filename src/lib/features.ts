/**
 * 功能开关。
 *
 * SHOW_ADMIN_TOOLS = false 时，家长页的「导入诗库」暂时隐藏（仅保留代码，后续作为超级管理员功能开放）。
 * 「备份与恢复」属于每个用户都需要的兜底能力，不再受此开关控制。
 * 需要启用导入时把下面的值改为 true 即可。
 */
export const SHOW_ADMIN_TOOLS = false;
