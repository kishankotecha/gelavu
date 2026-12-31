export const env = {
  get APP_URL() {
    if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL;
    if (typeof window !== "undefined") return window.location.origin;
    return "http://localhost:3000";
  },
  get API_URL() {
    if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
    if (typeof window !== "undefined") return "/backend-api";
    return "http://127.0.0.1:4001/api";
  },
  RAZORPAY_KEY_ID: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_demo",
  IS_PRODUCTION: process.env.NODE_ENV === "production",
};
