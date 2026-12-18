// Placeholder rider identity until rider profiles exist.
export const DRIVER_NAME = 'Kuya Marco';
export const PIN_REQUEST_COOLDOWN_SECONDS = 30;

export function buildPinRequestMessage(
  driverName: string,
  orderNumber: string
): string {
  return `Hi, this is ${driverName}, your rider. I have delivered your order ${orderNumber}. Please give me your 4-digit pickup PIN so I can confirm the delivery. Thank you!`;
}
