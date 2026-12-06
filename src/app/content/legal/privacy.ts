import type { LegalDocument } from './types'
import {
  LEGAL_ENTITY as E, ARCO_RESPONSE_BUSINESS_DAYS, ARCO_EFFECTIVE_BUSINESS_DAYS, DATA_RETENTION_AFTER_CANCEL_DAYS,
} from '@/app/config/legal'

/**
 * Aviso de Privacidad Integral conforme a la Ley Federal de Protección de Datos Personales
 * en Posesión de los Particulares (LFPDPPP, DOF 20/03/2025). Borrador base: debe revisarlo
 * un abogado antes de considerarse definitivo.
 */
export const PRIVACY: LegalDocument = {
  title: 'Aviso de Privacidad Integral',
  summary: `Explica qué datos personales trata ${E.brand}, para qué, con quién los comparte y cómo puedes ejercer tus derechos.`,
  sections: [
    {
      id: 'responsable',
      title: '1. Responsable',
      blocks: [
        `${E.legalName} (RFC ${E.rfc}), con domicilio en ${E.address}, es responsable del tratamiento de los datos personales de las personas que usan la plataforma ${E.brand} para administrar un negocio. Contacto de privacidad: ${E.privacyEmail}.`,
      ],
    },
    {
      id: 'encargado',
      title: '2. Datos de los clientes de cada negocio',
      blocks: [
        `Cuando un negocio emite pases a sus clientes, el negocio es el responsable de esos datos y ${E.brand} actúa como encargado: los tratamos únicamente para prestar el servicio al negocio y conforme a sus instrucciones. Si eres cliente de un negocio, consulta su aviso de privacidad y dirige tus solicitudes primero a él; también puedes escribirnos y lo canalizaremos.`,
        'Datos de clientes finales que podemos tratar por cuenta del negocio: nombre, teléfono, correo electrónico, fotografía (membresías), historial de visitas, sellos, puntos, saldos y canjes, y los identificadores técnicos de Apple Wallet o Google Wallet necesarios para actualizar el pase.',
      ],
    },
    {
      id: 'datos',
      title: '3. Datos que recabamos de los negocios',
      blocks: [
        { list: [
          'Identificación y contacto: correo electrónico, nombre del negocio, giro y país.',
          'Acceso: contraseña cifrada (nunca en texto claro) o identificador de Google si inicias sesión con Google.',
          'Facturación: plan, historial de pagos y datos fiscales. Los datos de tarjeta los procesa Stripe; nosotros no los almacenamos.',
          'Uso y seguridad: registros de actividad, dirección IP, navegador, cookies de sesión e historial de accesos de soporte.',
          'Contenido: logotipos, colores, textos y reglas de tus wallets.',
        ] },
        'No recabamos datos personales sensibles de los negocios.',
      ],
    },
    {
      id: 'finalidades',
      title: '4. Finalidades',
      blocks: [
        'Finalidades necesarias para el servicio:',
        { list: [
          'Crear y administrar tu cuenta y la de tu equipo.',
          'Generar, enviar y actualizar pases de Apple Wallet y Google Wallet.',
          'Procesar pagos, facturar y cumplir obligaciones legales.',
          'Brindar soporte técnico, incluido el acceso en modo soporte que puedes desactivar.',
          'Mantener la seguridad, prevenir fraudes y abusos.',
        ] },
        'Finalidades secundarias (puedes oponerte sin que afecte el servicio):',
        { list: [
          'Enviarte novedades, encuestas y comunicaciones comerciales de Tribo.',
          'Elaborar estadísticas agregadas para mejorar el producto.',
        ] },
        `Para oponerte a las finalidades secundarias escribe a ${E.privacyEmail}.`,
      ],
    },
    {
      id: 'transferencias',
      title: '5. Con quién compartimos datos',
      blocks: [
        'Para operar el servicio usamos proveedores que tratan datos por nuestra cuenta (remisiones) bajo obligaciones de confidencialidad y seguridad:',
        { list: [
          'Infraestructura y base de datos en la nube (hospedaje de la aplicación).',
          'Stripe (pagos y facturación).',
          'Apple y Google (emisión y actualización de pases en sus wallets).',
          'Servicios de correo electrónico y SMS para notificaciones.',
          'Servicio de alojamiento de imágenes para logotipos y fotografías.',
          'WhatsApp (Meta), solo si el negocio conecta su número para enviar pases.',
        ] },
        'Algunos de estos proveedores pueden estar fuera de México. Solo transferimos datos a terceros distintos de estos proveedores cuando la ley lo permite sin tu consentimiento (por ejemplo, por requerimiento de autoridad competente) o con tu consentimiento.',
      ],
    },
    {
      id: 'arco',
      title: '6. Derechos ARCO y revocación del consentimiento',
      blocks: [
        `Puedes acceder a tus datos, rectificarlos, cancelarlos u oponerte a su tratamiento (derechos ARCO), así como revocar tu consentimiento, enviando una solicitud a ${E.privacyEmail} con:`,
        { list: [
          'Tu nombre y correo de la cuenta para comunicarte la respuesta.',
          'Documento que acredite tu identidad o, en su caso, la de tu representante.',
          'La descripción clara de los datos y del derecho que deseas ejercer.',
        ] },
        `Responderemos en un máximo de ${ARCO_RESPONSE_BUSINESS_DAYS} días hábiles y, si procede, la haremos efectiva dentro de los ${ARCO_EFFECTIVE_BUSINESS_DAYS} días hábiles siguientes. Si no estás conforme con la respuesta, puedes acudir a la autoridad en materia de protección de datos personales (Secretaría Anticorrupción y Buen Gobierno).`,
      ],
    },
    {
      id: 'conservacion',
      title: '7. Conservación y seguridad',
      blocks: [
        `Conservamos los datos mientras tu cuenta esté activa y hasta ${DATA_RETENTION_AFTER_CANCEL_DAYS} días después de cancelarla, salvo lo que debamos conservar por obligación legal. Aplicamos medidas de seguridad administrativas, técnicas y físicas: cifrado en tránsito, contraseñas cifradas, tokens con expiración y registro de accesos de soporte.`,
      ],
    },
    {
      id: 'cookies',
      title: '8. Cookies y tecnologías similares',
      blocks: [
        'Usamos cookies estrictamente necesarias para mantener tu sesión iniciada y la seguridad de la cuenta (por ejemplo, cookies de sesión y de soporte, marcadas como seguras). No usamos cookies de publicidad. Puedes borrarlas desde tu navegador, aunque tendrás que iniciar sesión de nuevo.',
      ],
    },
    {
      id: 'limitar',
      title: '9. Limitar el uso o divulgación',
      blocks: [
        `Puedes pedir que dejemos de enviarte comunicaciones comerciales en cualquier momento usando el enlace de baja de cada correo o escribiendo a ${E.privacyEmail}.`,
      ],
    },
    {
      id: 'cambios',
      title: '10. Cambios a este aviso',
      blocks: [
        `Cualquier cambio se publicará en ${E.website}/privacidad con su fecha de actualización y, si es relevante, te lo notificaremos por correo o dentro de la plataforma.`,
      ],
    },
  ],
}
