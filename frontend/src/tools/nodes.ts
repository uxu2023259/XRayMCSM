
export function computeNodeName(ip: string, available: boolean, remark?: string) {
  if (!ip) return "请选择节点";
  const online = available ? "" : "(离线)";
  return remark ? `${remark} - ${ip} ${online}` : `${ip} ${online}`;
}
