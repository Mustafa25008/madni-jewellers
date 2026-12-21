export const notices = {
  login:"Signed in successfully.", signup:"Account created.", logout:"Signed out.",
  order:"Order placed successfully.", receipt:"Payment proof uploaded.",
  reply:"Reply sent.", inquiry:"Inquiry sent.", rate:"Gold rate updated.", refund:"Refund recorded.",
  orderUpdate:"Order updated.", created:"Product created.", updated:"Product updated.",
  setup:"Admin account created.", proofFailed:"Order placed, but payment proof upload failed.",
  cleanup:"Product saved. Photo cleanup will retry automatically.",
  failed:"Could not save changes. Please check the details and try again.",
  photoFailed:"Could not upload product photos. Please try again.",
  uploadFailed:"Could not upload payment proof.", authFailed:"Could not sign in. Check your details.",
  signupFailed:"Could not create your account. Check your details.",
  checkoutFailed:"Order not placed. Please check your checkout details."
} as const;
export type Notice = keyof typeof notices;
