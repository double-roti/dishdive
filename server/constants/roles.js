// Single source of truth for role names.
// API / JWT / frontend always use the four names below. "Guest" is NOT stored: it is simply
// an unauthenticated request.
//
// The team's locked User schema stores roles as 'user' | 'owner' | 'admin', so we translate
// at the boundary (DB_ROLES) instead of changing the shared schema.
const ROLES = Object.freeze({
  GUEST: "Guest",
  USER: "Registered User",
  RESTAURANT: "Restaurant",
  ADMIN: "Admin",
});

const DB_ROLES = Object.freeze({
  [ROLES.USER]: "user",
  [ROLES.RESTAURANT]: "owner",
  [ROLES.ADMIN]: "admin",
});

// Roles a person may choose for themselves at public registration (never Admin/Guest).
const REGISTERABLE_ROLES = [ROLES.USER, ROLES.RESTAURANT];

const toDbRole = (apiRole) => DB_ROLES[apiRole];
const toApiRole = (dbRole) => Object.keys(DB_ROLES).find((k) => DB_ROLES[k] === dbRole) || null;

module.exports = { ROLES, DB_ROLES, REGISTERABLE_ROLES, toDbRole, toApiRole };
