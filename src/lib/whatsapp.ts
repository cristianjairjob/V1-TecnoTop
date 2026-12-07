export function normalizedPhone(value: string) {
  const digits = value.replace(/[\s()+-]/g, "");
  const national = digits.replace(/^57(?=3\d{9}$)/, "");
  return /^3\d{9}$/.test(national) ? national : null;
}
export function whatsappUrl(value: string) {
  const phone = normalizedPhone(value);
  return phone ? `https://wa.me/57${phone}` : null;
}

export function cleanWhatsAppInput(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("57") && (digits.length > 10 || digits.startsWith("573"))) digits = digits.slice(2);
  return digits.slice(0, 10);
}
