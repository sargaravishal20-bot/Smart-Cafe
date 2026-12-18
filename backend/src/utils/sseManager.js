// Keeps track of open Server-Sent Events (SSE) connections in memory
const staffClients = new Set();
const orderClients = new Map(); // orderNumber -> Set of Express res objects

function sendEvent(res, eventName, data) {
  res.write(`event: ${eventName}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function addStaffClient(res) {
  staffClients.add(res);
  res.on("close", () => {
    staffClients.delete(res);
  });
}

function addOrderClient(orderNumber, res) {
  if (!orderClients.has(orderNumber)) {
    orderClients.set(orderNumber, new Set());
  }
  orderClients.get(orderNumber).add(res);

  res.on("close", () => {
    const clients = orderClients.get(orderNumber);
    if (clients) {
      clients.delete(res);
      if (clients.size === 0) {
        orderClients.delete(orderNumber);
      }
    }
  });
}

// Notify all connected staff dashboards about a new or updated order
function notifyStaff(eventName, order) {
  for (const res of staffClients) {
    sendEvent(res, eventName, order);
  }
}

// Notify the specific customer watching their order tracker page
function notifyCustomerOrder(orderNumber, order) {
  const clients = orderClients.get(orderNumber);
  if (!clients) return;

  for (const res of clients) {
    sendEvent(res, "order_updated", order);
  }
}

module.exports = {
  sendEvent,
  addStaffClient,
  addOrderClient,
  notifyStaff,
  notifyCustomerOrder,
};
