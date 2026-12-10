# FastGo: criterios de calidad de las interfaces

## Contratos y responsabilidades

- Flutter: pantallas, servicios HTTP, proveedores de estado y componentes
  reutilizables. NestJS decide disponibilidad, precios, cobertura y permisos.
  El checkout utiliza POST /api/checkout/quote con carrito y dirección.
  El importe confirmado se envía como expected_total_amount; si cambia,
  el servidor devuelve 409 y el cliente vuelve a cotizar. Las estimaciones
  del carrito no son el precio final. La cobertura no verificada se muestra
  explícitamente (producción requiere zonas configuradas).
- React: rutas por rol con carga diferida, layouts persistentes, cliente HTTP
  con timeout y componentes reutilizables. Las vistas de pedidos utilizan
  tipos compartidos, filtros reales y una búsqueda insensible a tildes.
  Las mutaciones se bloquean mientras están en curso; sus errores se conservan
  aunque se actualice la lista. Los estados permitidos los valida el backend.
- El seguimiento conserva datos previos ante un fallo temporal y vuelve a
  consultar. Las valoraciones de pedidos entregados se guardan mediante la API.
  No inventar acompañamientos, descuentos, ubicaciones ni confirmaciones.

## Validación reproducible

Desde frontedweb_admin: npm run build; node --test tests/orderSearch.test.ts;
npm audit --omit=dev. Node 24 admite la prueba TypeScript sin compilación.
Desde flutter_app: flutter test --no-pub; flutter analyze --no-pub.
Desde app_backend: npm run build; npm test -- --runInBand;
npm run test:e2e -- --runInBand; npm run lint:check.

## Alcance y deuda restante

No se ha certificado aún el flujo visual completo en dispositivos reales ni
la accesibilidad con lector de pantalla. Validar pantallas de 320–1440 px,
teclado, contraste, foco, sesión expirada y pérdida de red. El mapa es un
chunk independiente de tamaño considerable. El lint global de React aún
contiene deuda de tipos y hooks en pantallas ajenas a la revisión principal;
no desactivar reglas para ocultarla. Flutter mantiene avisos de API
obsoleta en otras pantallas. La auditoría npm de producción no sustituye
la revisión de las dependencias de desarrollo.

Pendientes operativos: pruebas E2E autenticadas cliente–comercio–repartidor
con datos aislados, paginación de listas grandes en servidor, zonas reales,
Valhalla/Photon activos, pagos electrónicos y liquidaciones reales.
