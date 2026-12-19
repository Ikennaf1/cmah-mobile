export const hasRole = (user, role) => {
    if (!user || !role) return false;
  
    return Array.isArray(user.roles) &&
      user.roles.includes(role);
  };
  
  export const hasAnyRole = (user, roles = []) => {
    if (!user) return false;
  
    return roles.some((role) => hasRole(user, role));
  };
  
  export const hasPermission = (user, permission) => {
    if (!user || !permission) return false;
  
    return Array.isArray(user.permissions) &&
      user.permissions.includes(permission);
  };
  
  export const hasAnyPermission = (user, permissions = []) => {
    if (!user) return false;
  
    return permissions.some((permission) =>
      hasPermission(user, permission)
    );
  };
  
  export const hasAllPermissions = (user, permissions = []) => {
    if (!user) return false;
  
    return permissions.every((permission) =>
      hasPermission(user, permission)
    );
  };
  
  export const canAccess = (
    user,
    { roles = [], permissions = [], requireAllPermissions = false } = {}
  ) => {
    if (!user) return false;
  
    const roleAllowed =
      roles.length === 0 || hasAnyRole(user, roles);
  
    const permissionAllowed =
      permissions.length === 0 ||
      (requireAllPermissions
        ? hasAllPermissions(user, permissions)
        : hasAnyPermission(user, permissions));
  
    return roleAllowed && permissionAllowed;
  };
  