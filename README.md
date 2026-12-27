# Aicorebots

Sitio web de Aicore Agency (aicorebots.com). HTML, CSS y JS estáticos, sin build ni dependencias.

## Estructura

```
index.html            Home
productos/index.html  Índice de productos (/productos/)
productos/*/           Una página por producto
assets/home.css        Estilos de la portada
assets/home.js         Movimiento de la portada con el scroll
assets/formulario.js   Envía el formulario de contacto al CRM (crm.aicorebots.com)
assets/nucleo.js       Núcleo 3D de cubos en WebGL2 (portada)
assets/interior.css    Estilo nuevo de las páginas interiores (se carga al final)
assets/img/            Pantallas de los productos y piezas de redes
assets/site.css       Base de las páginas interiores
assets/site.js         JS de las páginas interiores
assets/ficha.css       Páginas de producto (sobre home.css): escenas "Hoy / Con el producto"
assets/ficha.js        Interruptores y piezas interactivas de esas páginas
assets/favicon.svg
Dockerfile            nginx:alpine
nginx.conf
robots.txt, sitemap.xml
llms.txt              Resumen legible por máquina en la raíz
llms-full.txt         Texto completo de cada ruta
docs/superpowers/     Specs y planes de diseño SEO
```

## Verificar un build

El build corre en Dokploy (o en Actions), no en local. Para comprobar que
`llms.txt` y `llms-full.txt` llegan al contenedor:

```bash
docker build -t aicore-seo:test .
docker run --rm aicore-seo:test ls -la /usr/share/nginx/html/
docker run --rm -p 8080:80 aicore-seo:test
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/llms.txt
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/llms-full.txt
```

Ambos deben imprimir `200`. Sin esto no se nota: un `COPY` que falta deja el
archivo fuera de la imagen y ningún paso del build falla.

## Desarrollo local

```bash
python3 -m http.server 8080
# http://localhost:8080
```

## Despliegue en Dokploy

1. Application, Provider: GitHub, repo `LeonardoPS1/Aicorebots`, rama `main`.
2. Build Type: `Dockerfile`, Docker File: `./Dockerfile`, Docker Context Path: `.`.
3. Domains: `aicorebots.com`, puerto del contenedor `80`, HTTPS con Let's Encrypt.
4. Activar Auto Deploy para que cada push a `main` redespliegue.

## Pendientes antes de publicar

- Reemplazar el número de WhatsApp `56900000000` (buscar en `index.html` y `productos/index.html`).
- Confirmar el correo `hola@aicorebots.com`.
- Revisar el estado de cada producto (badges en `productos/index.html`).
