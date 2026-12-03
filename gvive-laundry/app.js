import { drinks, minimumHours, pickupAfter, priceService, services, timeError, vietnamInputValue, vietnamTimestamp } from './booking.js';

const $ = (id) => document.getElementById(id);
const quantities = new Map();
const serviceRows = new Map();
const drinkQuantities = drinks.map(() => 0);
const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const quantityFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const dateFormat = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short', hourCycle: 'h23' });
const hotline = '+84327778668';
const dropoff = $('dropoff');
const pickup = $('pickup');
const form = $('booking-form');
const dialog = $('order-dialog');
const quickTimes = Array.from(document.querySelectorAll('[data-delay]'));

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function control(text, label, className) {
  const button = element('button', text, className);
  button.type = 'button';
  button.setAttribute('aria-label', label);
  return button;
}

function orderLines() {
  const selectedServices = Array.from(quantities, ([id, quantity]) => {
    if (quantity === null) return { label: services[id].name, price: null, invalid: true };
    const { name, unit } = services[id];
    return { label: name + ' · ' + quantityFormat.format(quantity) + ' ' + unit, price: priceService(id, quantity) };
  });
  const selectedDrinks = drinks.flatMap(({ name, price }, index) => {
    const quantity = drinkQuantities[index];
    return quantity ? [{ label: name + ' × ' + quantity, price: quantity * price }] : [];
  });
  return [...selectedServices, ...selectedDrinks];
}

function refreshSummary() {
  const lines = orderLines();
  const list = $('summary-lines');
  list.replaceChildren();
  if (!lines.length) list.append(element('li', 'Chưa chọn dịch vụ hoặc đồ uống.', 'empty'));
  let total = 0;
  for (const { label, price, invalid } of lines) {
    const item = element('li');
    item.append(element('span', label), element('strong', price === null ? (invalid ? 'Nhập số lượng' : 'Hỏi tiệm') : money.format(price)));
    list.append(item);
    total += price ?? 0;
  }
  const pending = lines.some(({ price, invalid }) => price === null && !invalid);
  $('total').textContent = money.format(total);
  $('summary-note').textContent = pending
    ? 'Tạm tính chưa gồm các món cần tiệm báo giá.'
    : 'Tiệm xác nhận giá cuối cùng sau khi kiểm tra đồ.';
  const count = drinkQuantities.reduce((sum, quantity) => sum + quantity, 0);
  $('drink-count').hidden = count === 0;
  $('drink-count').textContent = count + ' ly';
  if (quantities.size > 0) $('order-error').hidden = true;
}

function refreshServiceOptions() {
  const select = $('service-select');
  const selected = select.value;
  select.replaceChildren();
  for (const [id, service] of Object.entries(services)) {
    if (quantities.has(id)) continue;
    const option = element('option', service.name);
    option.value = id;
    select.append(option);
  }
  if (Array.from(select.options).some((option) => option.value === selected)) select.value = selected;
  if (!select.options.length) select.append(element('option', 'Đã thêm tất cả dịch vụ'));
  select.disabled = quantities.size === Object.keys(services).length;
  $('add-service').disabled = select.disabled;
}

function addService(id) {
  if (quantities.has(id)) return serviceRows.get(id);
  const service = services[id];
  const row = element('div', '', 'line');
  const info = element('div');
  const price = element('small');
  info.append(element('strong', service.name), price);

  const stepper = element('div', '', 'stepper');
  const decrement = control('−', 'Giảm số lượng ' + service.name);
  const increment = control('+', 'Tăng số lượng ' + service.name);
  const input = element('input');
  input.type = 'number';
  input.inputMode = service.step === 1 ? 'numeric' : 'decimal';
  input.min = service.step;
  input.max = 99;
  input.step = service.step;
  input.required = true;
  input.value = service.initial;
  input.setAttribute('aria-label', service.name + ' (' + service.unit + ')');
  stepper.append(decrement, input, element('span', service.unit, 'unit'), increment);

  function updateQuantity() {
    const valid = input.validity.valid;
    const quantity = input.valueAsNumber;
    quantities.set(id, valid ? quantity : null);
    const estimate = valid ? priceService(id, quantity) : null;
    price.textContent = !valid ? 'Nhập số lượng hợp lệ' : estimate === null ? 'Tiệm báo giá' : money.format(estimate);
    decrement.disabled = valid && quantity <= service.step;
    increment.disabled = valid && quantity >= 99;
    refreshSummary();
  }

  function changeQuantity(direction) {
    const base = quantities.get(id) ?? service.initial;
    const next = Math.round((base + service.step * direction) * 10) / 10;
    input.value = Math.min(99, Math.max(service.step, next));
    updateQuantity();
  }

  input.addEventListener('input', updateQuantity);
  decrement.addEventListener('click', () => changeQuantity(-1));
  increment.addEventListener('click', () => changeQuantity(1));
  const remove = control('×', 'Bỏ dịch vụ ' + service.name, 'remove-line');
  remove.addEventListener('click', () => {
    quantities.delete(id);
    serviceRows.delete(id);
    row.remove();
    refreshServiceOptions();
    refreshSummary();
    $('service-select').focus();
  });
  row.append(info, stepper, remove);
  $('service-lines').append(row);
  serviceRows.set(id, input);
  updateQuantity();
  refreshServiceOptions();
  return input;
}

function renderDrinks() {
  for (const [index, { name, price }] of drinks.entries()) {
    const item = element('li');
    const label = element('div');
    label.append(element('strong', name), element('small', money.format(price)));
    const controls = element('div', '', 'stepper');
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', name);
    const down = control('−', 'Bớt một ly ' + name);
    const quantity = element('output', '0');
    quantity.setAttribute('aria-label', 'Số ly ' + name);
    const up = control('+', 'Thêm một ly ' + name);
    down.disabled = true;
    function change(delta) {
      drinkQuantities[index] += delta;
      const count = drinkQuantities[index];
      quantity.textContent = count;
      down.disabled = count === 0;
      up.disabled = count === 99;
      $('drink-live').textContent = name + '. Số ly trong đơn ' + count + '.';
      refreshSummary();
    }
    down.addEventListener('click', () => change(-1));
    up.addEventListener('click', () => change(1));
    controls.append(down, quantity, up);
    item.append(label, controls);
    $('drink-list').append(item);
  }
}

function updateTimes({ showError = false } = {}) {
  dropoff.min = vietnamInputValue(Date.now());
  const hasDropoff = Number.isFinite(vietnamTimestamp(dropoff.value));
  pickup.min = hasDropoff ? pickupAfter(dropoff.value, minimumHours) : '';
  const error = timeError(dropoff.value, pickup.value);
  $('time-error').textContent = error;
  $('time-error').hidden = !showError || !error;
  for (const button of quickTimes) {
    button.disabled = !hasDropoff;
    const selected = hasDropoff && pickup.value === pickupAfter(dropoff.value, Number(button.dataset.delay));
    button.setAttribute('aria-pressed', String(selected));
  }
  return error;
}

dropoff.value = vietnamInputValue(Math.ceil(Date.now() / 300000) * 300000);
pickup.value = pickupAfter(dropoff.value, minimumHours);
updateTimes();
dropoff.addEventListener('input', () => updateTimes({ showError: true }));
pickup.addEventListener('input', () => updateTimes({ showError: true }));
for (const button of quickTimes) {
  button.addEventListener('click', () => {
    pickup.value = pickupAfter(dropoff.value, Number(button.dataset.delay));
    updateTimes({ showError: true });
  });
}

$('add-service').addEventListener('click', () => addService($('service-select').value).focus());
for (const link of document.querySelectorAll('[data-book]')) {
  link.addEventListener('click', () => addService(link.dataset.book).focus({ preventScroll: true }));
}

form.addEventListener('invalid', ({ target }) => {
  if (target === dropoff || target === pickup) updateTimes({ showError: true });
}, true);

const customerName = $('customer-name');
const customerPhone = $('customer-phone');
for (const field of [customerName, customerPhone]) {
  field.addEventListener('input', () => field.setCustomValidity(''));
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (updateTimes({ showError: true })) {
    (dropoff.validity.valid ? pickup : dropoff).focus();
    return;
  }
  if (!quantities.size) {
    $('order-error').hidden = false;
    $('order-error').textContent = 'Bạn hãy thêm ít nhất một dịch vụ giặt sấy.';
    $('service-select').focus();
    return;
  }
  const name = customerName.value.trim();
  const phone = customerPhone.value.replace(/[\s().-]/g, '');
  if (!name) {
    customerName.setCustomValidity('Vui lòng nhập tên của bạn.');
    customerName.reportValidity();
    return;
  }
  if (!/^\+?\d{9,15}$/.test(phone)) {
    customerPhone.setCustomValidity('Vui lòng nhập số điện thoại hợp lệ.');
    customerPhone.reportValidity();
    return;
  }
  const lines = orderLines();
  const notes = $('note').value.trim();
  const message = [
    'Chào G’Vive, mình muốn hẹn giặt sấy.',
    'Tên: ' + name,
    'SĐT: ' + phone,
    'Gửi đồ: ' + dateFormat.format(vietnamTimestamp(dropoff.value)),
    'Lấy đồ: ' + dateFormat.format(vietnamTimestamp(pickup.value)),
    ...lines.map(({ label, price }) => '• ' + label + ' — ' + (price === null ? 'xin báo giá' : money.format(price))),
    'Tạm tính: ' + $('total').textContent + (lines.some(({ price }) => price === null) ? ' (chưa gồm món cần báo giá)' : ''),
    ...(notes ? ['Ghi chú: ' + notes] : []),
    'Nhờ tiệm xác nhận giúp mình nhé!',
  ].join('\n');

  $('message').value = message;
  $('copy-status').textContent = '';
  const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  $('sms-link').href = 'sms:' + hotline + (appleMobile ? '&body=' : '?body=') + encodeURIComponent(message);
  dialog.showModal();
});

$('copy-message').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('message').value);
    $('copy-status').textContent = 'Đã sao chép yêu cầu đặt lịch.';
  } catch {
    $('message').focus();
    $('message').select();
    $('copy-status').textContent = 'Đã chọn nội dung. Bạn có thể sao chép từ ô tin nhắn.';
  }
});

renderDrinks();
refreshServiceOptions();
refreshSummary();
