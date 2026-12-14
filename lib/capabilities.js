// Round 726 — registry of the capability checks in lib/permissions.js, used by the Config > Team "Quyền" popup.
// id MUST equal the exported function name in lib/permissions.js. Each of those functions also returns true when the
// person has the id in profiles.extra_permissions (see hasExtra there), so an "extra" really is enforced wherever the
// code goes through lib/permissions.js. Server routes that do their own role check are not affected.
import * as P from "./permissions";

export const CAPABILITIES = [
  { id: "canManageTeamMembers", group: "Team & cấu hình", label: "Quản lý thành viên", desc: "Thêm / sửa thành viên trong Config > Team." },
  { id: "canManageOrgConfig", group: "Team & cấu hình", label: "Cấu hình tổ chức", desc: "Sửa các mục Config của tổ chức (package terms, platforms, ...)." },
  { id: "canManageDangerousConfig", group: "Team & cấu hình", label: "Cấu hình nâng cao (dev)", desc: "Các tab Config chỉ dành cho dev: thông báo, sessions, sidebar label." },
  { id: "canImpersonate", group: "Team & cấu hình", label: "View As (đóng vai người khác)", desc: "Xem app dưới góc nhìn của người khác." },
  { id: "canViewCrossTeam", group: "Team & cấu hình", label: "Xem chéo team", desc: "Thấy ticket / workstation / report của mọi team." },
  { id: "canSendSecretMessages", group: "Team & cấu hình", label: "Gửi Secret Messages", desc: "Gửi tin nhắn bí mật (phạm vi theo team)." },
  { id: "hasUnrestrictedSecretMessageReach", group: "Team & cấu hình", label: "Secret Messages không giới hạn", desc: "Gửi tới bất kỳ người / team / role." },

  { id: "canEditLockedDeadline", group: "Ticket", label: "Sửa deadline đã khóa", desc: "Phái Sinh / Batch Phái Sinh / Design." },
  { id: "canEditMediaBookingTicket", group: "Ticket", label: "Dựng package Media Booking", desc: "Mở popup xây package trong ticket Media Booking." },
  { id: "canEditPhuLucMaPL", group: "Ticket", label: "Sửa tay Mã PL (Phụ lục)", desc: "Ghi đè mã PL tự động." },
  { id: "canRunPackageSimulator", group: "Ticket", label: "Package Runner", desc: "Chạy fast-track package (dev)." },

  { id: "canViewProjectRightsType", group: "Release", label: "Xem PRJ (loại quyền dự án)", desc: "" },
  { id: "canEditProjectRightsType", group: "Release", label: "Sửa PRJ (loại quyền dự án)", desc: "" },
  { id: "canViewReleaseArPic", group: "Release", label: "Xem PIC AR", desc: "" },
  { id: "canEditReleaseArPic", group: "Release", label: "Sửa PIC AR", desc: "Chọn PIC AR trong chi tiết release." },
  { id: "canHoldRelease", group: "Release", label: "Dừng / hủy / mở lại sản phẩm", desc: "Tab Dừng sản phẩm trong chi tiết release (mặc định: Team Lead AR trở lên)." },
  { id: "canViewReleaseTags", group: "Release", label: "Xem tag release", desc: "" },
  { id: "canEditReleaseTags", group: "Release", label: "Sửa tag release", desc: "" },
  { id: "canViewPerformanceReport", group: "Báo cáo", label: "Performance report", desc: "Tab Performance và tạo link chia sẻ." },
];

// What the ROLE (+ teams) alone grants, ignoring extras.
export function roleGrants(person) {
  const base = { ...person, extra_permissions: [] };
  const out = {};
  for (const c of CAPABILITIES) {
    try { out[c.id] = !!P[c.id]?.(base); } catch { out[c.id] = false; }
  }
  return out;
}
// Extras that the role does not already cover (these get the "thêm" tag).
export function effectiveExtras(person) {
  const g = roleGrants(person);
  const list = Array.isArray(person?.extra_permissions) ? person.extra_permissions : [];
  return list.filter((id) => CAPABILITIES.some((c) => c.id === id) && !g[id]);
}
// Does this person hold the capability right now (role OR extra)?
export function holds(person, id) {
  try { return !!P[id]?.(person); } catch { return false; }
}
