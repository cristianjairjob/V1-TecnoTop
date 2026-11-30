// Synthetic values using the verified response structure; no real customer data.
export const dropiOrders200 = {
  isSuccess: true, status: 200, count: 1,
  objects: [{ id: 900001, name: "Cliente", surname: "Prueba", phone: "3000000000", city: "Cúcuta", state: "Norte de Santander", status: "BODEGA DESTINO",
    shipping_company: { name: "Transportadora de prueba" }, shipping_guide: "GUIA-PRUEBA", novedad_servientrega: "",
    servientrega_movements: [{ nom_mov: "CENTRO ACOPIO" }, { nom_mov: "BODEGA DESTINO" }],
    orderdetails: [{ product: { name: "Producto de prueba" } }] }],
};
