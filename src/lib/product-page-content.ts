import { comboList } from "./combos";
import { z } from "zod";
const short = z.string().max(200);
const text = z.string().max(2500);
export const safeLink = z.string().max(1000).refine(s => s === "" || (/^\/(?!\/)[^\s\\]*$/.test(s)) || (z.url().safeParse(s).success && s.startsWith("https://")), "Usa una ruta interna o un enlace HTTPS.");
const image = z.union([z.literal(""), z.url().refine(s=>s.startsWith("https://"))]);
const heading = { visible: z.boolean(), eyebrow: short, title: short };
export const sectionKeys = ["technical", "comparison", "purchase", "footer"] as const;
export const pageContentSchema = z.object({
  combos: comboList.optional(),
  singleOffer: z.boolean().optional(),
  visualReviews: z.array(z.object({author:z.string().trim().min(1).max(100),country:z.string().max(80),text:z.string().trim().min(1).max(2500),rating:z.number().int().min(1).max(5),image,photo:image,photoY:z.number().min(0).max(100).optional(),visible:z.boolean()})).max(50).default([]),
  visualReviewsTitle: short.default("Más de 1.000 colombianos ya los tienen"),
  visualReviewsSummary: short.default("★★★★★ 4,8 · 2.345 reseñas verificadas en la tienda"),
  reviews: z.array(z.object({author:z.string().trim().min(1).max(100),text:z.string().trim().min(1).max(2500),rating:z.number().int().min(1).max(5),photo:image.optional(),photoX:z.number().min(0).max(100).optional(),photoY:z.number().min(0).max(100).optional()})).max(50).default([]),
  comboNames: z.array(z.string().trim().min(1).max(60)).length(3).default(["Individual","Combo pareja","Combo familiar"]),
  order: z.array(z.enum(sectionKeys)).length(4).refine(a=>new Set(a).size===4),
  theme: z.object({ background: z.string().regex(/^#[0-9a-fA-F]{6}$/), accent: z.string().regex(/^#[0-9a-fA-F]{6}$/), text: z.string().regex(/^#[0-9a-fA-F]{6}$/) }),
  technical: z.object({ ...heading, image, imageAlt: short, imageSide: z.enum(["left","right"]), includesTitle: short, includes: z.array(short).max(20), specs: z.array(z.object({label:short,value:short})).max(20) }),
  comparison: z.object({ ...heading, description:text, ours:short, other:short, rows:z.array(z.object({label:short,ours:short,other:short})).max(20) }),
  purchase: z.object({ ...heading, steps:z.array(z.object({title:short,description:text,icon:z.enum(["phone","message","home","payment","truck","shield"])})).max(12), faqEyebrow:short, faqTitle:short, faqs:z.array(z.object({question:short,answer:text})).max(20) }),
  footer:z.object({visible:z.boolean(),brand:short,description:text,logo:image,contactTitle:short,email:z.union([z.literal(""),z.email()]),whatsapp:z.string().regex(/^\d{0,15}$/),hours:short,helpTitle:short,links:z.array(z.object({label:short,href:safeLink})).max(15),newsletterVisible:z.boolean(),newsletterTitle:short,newsletterDescription:text,newsletterButton:short,consentText:short})
});
export type ProductPageContent = z.infer<typeof pageContentSchema>;
export const defaultPageContent:ProductPageContent = {
 visualReviews:[],
 visualReviewsTitle:"Más de 1.000 colombianos ya los tienen",
 visualReviewsSummary:"★★★★★ 4,8 · 2.345 reseñas verificadas en la tienda",
 reviews:[],
 comboNames:["Individual","Combo pareja","Combo familiar"],
 order:["technical","comparison","purchase","footer"],
 theme:{background:"#082541",accent:"#42c7ff",text:"#f1f8ff"},
 technical:{visible:true,eyebrow:"FICHA DEL PRODUCTO",title:"Todo sobre tu próxima compra.",image:"",imageAlt:"",imageSide:"left",includesTitle:"Información de tu pedido",includes:["Elige tu producto, cantidad y colores disponibles.","Revisa tu selección antes de confirmar."],specs:[{label:"Forma de pago",value:"Contraentrega"},{label:"Envío al comprador",value:"Gratis"}]},
 comparison:{visible:true,eyebrow:"COMPARA",title:"Elige con toda la información.",description:"Revisa las condiciones de cada tienda antes de comprar.",ours:"TecnoTop",other:"Otras tiendas",rows:[{label:"Envío al comprador",ours:"Gratis",other:"Consultar"},{label:"Forma de pago",ours:"Contraentrega",other:"Consultar"},{label:"Atención",ours:"WhatsApp",other:"Consultar"}]},
 purchase:{visible:true,eyebrow:"ASÍ DE FÁCIL",title:"Lo pides hoy. Pagas al recibir.",steps:[{title:"Elige tu producto",description:"Selecciona la cantidad y el color de cada unidad.",icon:"phone"},{title:"Completa tus datos",description:"Indica tu nombre, celular y dirección de entrega.",icon:"message"},{title:"Revisamos tu pedido",description:"Te contactaremos si necesitamos confirmar información.",icon:"truck"},{title:"Paga al recibir",description:"Tu pedido se gestiona con pago contraentrega.",icon:"payment"}],faqEyebrow:"PREGUNTAS FRECUENTES",faqTitle:"Resolvemos tus dudas.",faqs:[{question:"¿Cómo pago mi pedido?",answer:"El pago es contraentrega: pagas al recibir."},{question:"¿El envío tiene costo?",answer:"El envío es gratuito para el comprador."},{question:"¿La fecha solicitada está confirmada?",answer:"La fecha solicitada está sujeta a disponibilidad y confirmación de la transportadora."},{question:"¿Cómo consulto las condiciones de garantía?",answer:"Consulta nuestras políticas de garantías, cambios y devoluciones o comunícate con TecnoTop por WhatsApp."}]},
 footer:{visible:true,brand:"TecnoTop",description:"Tecnología que conecta contigo. Compra con envío gratis y pago contraentrega.",logo:"",contactTitle:"CONTÁCTANOS",email:"",whatsapp:"",hours:"",helpTitle:"TE AYUDAMOS",links:[{label:"Contacto",href:"/contacto"},{label:"Envíos, cambios y garantías",href:"/politicas"},{label:"Privacidad y datos",href:"/politicas#privacidad"},{label:"Condiciones de compra",href:"/politicas#terminos"}],newsletterVisible:true,newsletterTitle:"OFERTAS ANTES QUE NADIE",newsletterDescription:"Registra tu correo para recibir novedades y ofertas de TecnoTop.",newsletterButton:"Quiero recibir ofertas",consentText:"Autorizo recibir novedades y ofertas de TecnoTop por correo y acepto la política de privacidad."}
};
const jblReviews = [{"author":"Juan Diaz","text":"Muchas gracias por la puntualidad, ya recibí el pedido. Me gustó mucho, quedé encantado con mi diadema.","rating":5},{"author":"Gladys Molina","text":"Muy buenos audífonos. Sonido impecable y la cancelación de ruido es genial para entrenar.","rating":5},{"author":"Cyntia Anndrezz","text":"Excelente calidad de sonido, graves profundos y batería duradera. Las llamadas y la cancelación de ruido son espectaculares.","rating":5},{"author":"Sebastian Valado","text":"Excelente producto, muy buen sonido para el precio. 100% recomendable.","rating":5},{"author":"Arthur Vilaquez","text":"Muy buen sonido y materiales que se sienten de excelente calidad. La cancelación de ruido funciona muy bien, no me arrepiento de la compra.","rating":5},{"author":"Liandra Valdez","text":"Me encantan, se ven súper lindos estéticamente y suenan genial. Muy buena compra.","rating":5},{"author":"Rodrigo Sanchez","text":"Muy lindos la verdad, me sorprendieron para bien. El volumen y la cancelación de ruido son un golazo, además son comodísimos. ¡Súper recomendados!","rating":5},{"author":"Renann Suarez","text":"Excelente producto, superó mis expectativas. La calidad de sonido es increíble, 100% recomendable.","rating":5}];
export function productPageContent(value:unknown, name=""):ProductPageContent {
 const parsed=pageContentSchema.safeParse(value && typeof value === "object" && !Array.isArray(value) ? {...defaultPageContent,...value} : value);
 const content=parsed.success?parsed.data:structuredClone(defaultPageContent);
 const hasReviews=typeof value==="object" && value!==null && "reviews" in value;
 if(!hasReviews && /jbl\s*tune\s*770\s*nc/i.test(name)) content.reviews=structuredClone(jblReviews);
 return content;
}
export const subscriptionSchema=z.object({productId:z.string().min(1).max(100),email:z.email().max(254).transform(s=>s.toLowerCase()),consent:z.literal(true)});
