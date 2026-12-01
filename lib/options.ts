import { titleCase } from "./format";

export const opt = (values: readonly string[], label: (v: string) => string = titleCase) =>
  values.map((v) => ({ value: v, label: label(v) }));

export const PLATFORM_OPTIONS = [
  { value: "ANDROID", label: "Android" },
  { value: "IOS", label: "iOS" },
  { value: "WEB", label: "Web" },
  { value: "UNKNOWN", label: "Unknown" },
];

export const METHOD_OPTIONS = [
  { value: "GOOGLE", label: "Google" },
  { value: "APPLE", label: "Apple" },
  { value: "EMAIL", label: "Email" },
  { value: "GUEST", label: "Guest" },
];

export const YES_NO = [
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];

export const SUSPEND_CATEGORIES = opt(["CHEATING", "COLLUSION", "ABUSIVE_CHAT", "BAD_NAME", "SPAM", "FRAUD", "OTHER"]);
