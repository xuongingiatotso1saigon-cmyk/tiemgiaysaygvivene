export const services = {
  clothes: { name: 'Quần áo', unit: 'kg', step: 0.1, initial: 1 },
  bedding: { name: 'Chăn, drap', unit: 'kg', step: 0.1, initial: 1 },
  shoes: { name: 'Giày, dép', unit: 'đôi', step: 1, initial: 1 },
  toys: { name: 'Thú bông', unit: 'kg', step: 0.1, initial: 1 },
  ironing: { name: 'Ủi đồ', unit: 'bộ', step: 1, initial: 1 },
};

export const drinks = [
  { name: 'Cà phê đen', price: 18000 },
  { name: 'Cà phê sữa', price: 20000 },
  { name: 'Bạc xỉu', price: 23000 },
  { name: 'Matcha', price: 23000 },
  { name: 'Cà phê caramel', price: 28000 },
  { name: 'Cacao', price: 23000 },
  { name: 'Cà phê muối', price: 23000 },
  { name: 'Cà phê sữa tươi', price: 25000 },
  { name: 'Cà phê hạnh nhân', price: 28000 },
  { name: 'Americano', price: 20000 },
  { name: 'Trà chanh tươi', price: 25000 },
];

export const minimumHours = 6;
const hour = 60 * 60 * 1000;
const vietnamOffset = 7 * hour;

export function priceService(id, quantity) {
  const units = Math.round(quantity * 10);
  switch (id) {
    case 'clothes':
      if (units <= 10) return 35000;
      if (units <= 20) return 40000;
      if (units <= 30) return 45000;
      return units * (units <= 50 ? 1400 : 1350);
    case 'bedding':
      return units < 15 ? 40000 : null;
    case 'toys':
      return units > 20 ? units * 4000 : null;
    case 'ironing':
      return quantity * 25000;
    default:
      return null;
  }
}

export function vietnamInputValue(timestamp) {
  return new Date(timestamp + vietnamOffset).toISOString().slice(0, 16);
}

export function vietnamTimestamp(input) {
  return input ? Date.parse(input + '+07:00') : NaN;
}

export function pickupAfter(dropoff, hours) {
  return vietnamInputValue(vietnamTimestamp(dropoff) + hours * hour);
}

export function timeError(dropoff, pickup, now = Date.now()) {
  const dropTime = vietnamTimestamp(dropoff);
  const pickupTime = vietnamTimestamp(pickup);
  if (!Number.isFinite(dropTime) || !Number.isFinite(pickupTime)) {
    return 'Bạn hãy chọn đầy đủ giờ gửi và giờ lấy đồ.';
  }
  if (dropTime < Math.floor(now / 60000) * 60000) {
    return 'Giờ gửi đồ phải từ thời điểm hiện tại trở đi.';
  }
  if (pickupTime - dropTime < minimumHours * hour) {
    return 'Giờ lấy đồ phải cách giờ gửi ít nhất 6 tiếng.';
  }
  return '';
}
