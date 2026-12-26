export function isPersonal(user) {
  return user != null && user.company_id == null;
}

export function isCompanyAdmin(user) {
  return user != null && user.company_id != null && user.role === "admin";
}

export function canApprove(user) {
  return user != null && user.company_id != null;
}

export function canConnectSite(user) {
  return isPersonal(user) || isCompanyAdmin(user);
}

export function roleLabel(user) {
  if (!user) return "";
  if (isPersonal(user)) return "Normal user";
  if (isCompanyAdmin(user)) return "Admin";
  if (user.role === "staff") return "Staff";
  return user.role || "";
}
