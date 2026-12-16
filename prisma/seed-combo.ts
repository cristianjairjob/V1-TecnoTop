import { db } from "../src/lib/db";
import { defaultPageContent as base, pageContentSchema } from "../src/lib/product-page-content";

export async function seedCombo() {
  const slug = "combo-3-en-1-bolso-antirrobo-parlante-smartwatch";
  const key = "seed-" + slug;
  if (await db.siteSetting.findUnique({where:{key}})) return;
  const images = [0,1].map(i=>"https://tecnotop.com.co/combo-3en1-"+i+".webp");
  const pageContent = pageContentSchema.parse({
    ...base, singleOffer:true, comboNames:["Combo Completo 3 en 1","Combo pareja","Combo familiar"],
    theme:{background:"#081D35",accent:"#42C7FF",text:"#FFFFFF"},
    technical:{...base.technical,eyebrow:"FICHA TÉCNICA • COMBO 3 EN 1",title:"Todo esto llega a tu puerta.",image:images[1],imageAlt:"Contenido del combo 3 en 1 · Imagen de referencia",includesTitle:"¿Qué incluye tu pedido?",
      includes:["Bolso bandolera antirrobo negro","Parlante portátil Charge 5 genérico","Smartwatch Y68","Manual del reloj","Manilla adicional de obsequio"],
      specs:[["Bolso negro","21 × 32 × 9 cm · Lona semi-impermeable y cuerina"],["Seguridad","Candado numérico, correa ajustable y pechera semiacolchada"],["Puerto USB","Requiere batería portátil propia, no incluida"],["Parlante","Bluetooth, batería recargable y graves profundos. Sin logos ni marquillas"],["Pantalla Y68","TFT de 1,44 pulgadas con botón táctil inferior"],["Reloj","30 g · 27 × 3,5 × 1,5 cm · 150 mAh · Bluetooth 4.0"],["FitPro","Android 5.0+ y iOS 9.0+"],["Notificaciones","WhatsApp, Facebook y redes sociales, solo lectura"],["Actividad","Pasos, calorías, distancia, sueño, caminar, correr, saltar y recordatorio sedentario"],["Bienestar","Estimaciones de ritmo cardíaco, presión y oxígeno. Sin uso médico"],["Funciones","Fondos personalizables, alarma antipérdida, buscador de teléfono, clima, control musical y cámara remota"]].map(([label,value])=>({label,value}))},
    comparison:{...base.comparison,title:"¿Por qué comprar por separado?",description:"Seguridad, música y tecnología en un solo pedido.",ours:"Combo 3 en 1 TecnoTop",other:"Por separado",rows:[["Precio","$149.900","Depende de cada tienda"],["Bolso con clave","Incluido","Compra adicional"],["Puerto USB","Incluido","Según modelo"],["Parlante Bluetooth","Incluido","Compra adicional"],["Smartwatch Y68","Incluido","Compra adicional"],["Manilla extra","Gratis","Según vendedor"],["Envío","Gratis","Puede generar varios cobros"],["Contraentrega","Disponible","Según vendedor"],["Gestión","Un pedido","Hasta tres pedidos"]].map(([label,ours,other])=>({label,ours,other}))},
    purchase:{...base.purchase,eyebrow:"COMPRA FÁCIL Y SEGURA",title:"Lo pides hoy. Pagas al recibirlo.",steps:[{icon:"phone",title:"Elige tu combo",description:"Selecciona Combo Completo 3 en 1 y pulsa Comprar ahora."},{icon:"message",title:"Completa tus datos",description:"Indica tu nombre, WhatsApp, ciudad y dirección."},{icon:"truck",title:"Confirmamos tu pedido",description:"Coordinamos el envío por WhatsApp."},{icon:"payment",title:"Recibe y paga",description:"Paga $149.900 al recibir tu paquete."}],faqTitle:"Lo que más nos preguntan.",faqs:[
      ["¿Qué recibo por $149.900?","Bolso, parlante, reloj con manual y una manilla extra de regalo. Envío incluido."],
      ["¿Debo pagar por adelantado?","No. Paga a la transportadora cuando recibas tu pedido."],
      ["¿Cuánto tarda en llegar?","Ciudades principales de 2 a 3 días hábiles, intermedias de 3 a 5 y zonas alejadas de 5 a 7. Según cobertura y operación de la transportadora."],
      ["¿Cómo configuro la clave?","Sigue las instrucciones del candado y comprueba tu nueva combinación antes de cerrar el bolso. Podemos ayudarte por WhatsApp."],
      ["¿El bolso carga el celular?","Conecta tu propia batería portátil por dentro y el cable del celular al puerto exterior."],
      ["¿Es un parlante de marca?","Es un modelo genérico estilo Charge 5, sin logos ni marquillas."],
      ["¿Cómo vinculo el reloj?","Instala FitPro, activa Bluetooth, concede los permisos necesarios y busca el Y68 desde la aplicación."],
      ["¿Toda la pantalla es táctil?","Se controla desde el botón circular traslúcido ubicado debajo de la pantalla."],
      ["¿Puedo responder mensajes? ¿Cuánto dura la batería?","Solo permite leer notificaciones. La autonomía del reloj de 150 mAh y del parlante varía según el uso."],
      ["¿Qué garantía tengo?","30 días por defectos de fabricación. Cambios voluntarios en los primeros 3 días, sin uso y en estado original. Recomendamos grabar la apertura. Se conservan tus derechos como consumidor."]
    ].map(([question,answer])=>({question,answer}))},
    footer:{...base.footer,whatsapp:"573045939644",email:"tecnotop.com.co@gmail.com",newsletterTitle:"¡Recibe nuestras ofertas antes que nadie!",newsletterDescription:"Descubre nuevos productos, combos especiales y descuentos exclusivos en tu correo.",newsletterButton:"¡Quiero ofertas!"},
    visualReviewsTitle:"Así se disfruta el Combo 3 en 1.",visualReviewsSummary:"Seguridad, música y tecnología para acompañarte todos los días.",
    visualReviews:[["Santiago M.","Bogotá","Todo lo que necesitaba en un solo paquete"],["Valentina G.","Medellín","El bolso con clave es mi parte favorita"],["Andrés R.","Cali","La música me acompaña a todas partes"],["Laura P.","Barranquilla","Me encanta poder revisar mis notificaciones"],["Sebastián R.","Bucaramanga","Muy práctico para salir de viaje"],["Daniela R.","Cúcuta","Tres productos para todos los días"]].map(([author,country,text],i)=>({author:"DEMO · "+author,country,text,rating:5,image:i===0?images[1]:"",photo:"",visible:false}))
  });
  await db.$transaction(async tx=>{
    const category=await tx.category.upsert({where:{slug:"combos-tecnologicos"},update:{},create:{slug:"combos-tecnologicos",name:"Combos tecnológicos",description:"Tecnología para tu día a día",visible:false}});
    await tx.product.upsert({where:{slug},update:{},create:{slug,categoryId:category.id,status:"DRAFT",stock:0,salePrice:149900,position:1,featured:true,images,pageContent,
      name:"Combo 3 en 1: Bolso Antirrobo + Parlante Charge 5 + Smartwatch Y68",
      description:"Tres productos. Un solo precio. Lleva tus pertenencias cerca del cuerpo con la bandolera negra de clave numérica y puerto USB para tu batería portátil. Disfruta tu música con el parlante Bluetooth genérico estilo Charge 5 y consulta notificaciones desde tu muñeca con el Y68. Recibe una manilla extra de regalo. Envío gratis a Colombia y pago contraentrega.",
      highlights:["🎒 Bolso negro con clave y puerto USB","🔊 Parlante portátil Bluetooth con graves profundos","⌚ Smartwatch Y68 + manilla extra GRATIS"]}});
    await tx.siteSetting.create({data:{key,value:{sku:"TT-COMBO-3EN1-001"}}});
  });
}
