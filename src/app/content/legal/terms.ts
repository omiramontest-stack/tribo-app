import type { LegalDocument } from './types'
import {
  LEGAL_ENTITY as E, TRIAL_DAYS, DATA_RETENTION_AFTER_CANCEL_DAYS, PRICE_CHANGE_NOTICE_DAYS, LIABILITY_CAP_MONTHS,
} from '@/app/config/legal'

/**
 * Términos y Condiciones de uso de la plataforma (relación B2B con los negocios).
 * Borrador base para México: debe revisarlo un abogado antes de considerarse definitivo.
 */
export const TERMS: LegalDocument = {
  title: 'Términos y Condiciones de Uso',
  summary: `Estas condiciones regulan el uso de ${E.brand}, la plataforma para crear y administrar pases digitales de lealtad para Apple Wallet y Google Wallet. Al crear una cuenta o usar el servicio, aceptas estos términos.`,
  sections: [
    {
      id: 'partes',
      title: '1. Quiénes somos y a quién aplican',
      blocks: [
        `${E.brand} es operado por ${E.legalName} (RFC ${E.rfc}), con domicilio en ${E.address} ("${E.brand}", "nosotros").`,
        `Estos términos aplican a toda persona física o moral que crea una cuenta para administrar un negocio en la plataforma ("el Negocio", "tú"), así como a los miembros de su equipo que acceden con su autorización. Quien acepta en nombre de una empresa declara tener facultades para obligarla.`,
        'Los clientes finales del Negocio (quienes reciben un pase) no son parte de este contrato: su relación es directamente con el Negocio.',
      ],
    },
    {
      id: 'servicio',
      title: '2. El servicio',
      blocks: [
        `${E.brand} permite diseñar wallets (sellos, puntos, cashback, membresías, paquetes y otros), emitir pases para Apple Wallet y Google Wallet, registrar visitas y canjes, enviar enlaces de descarga (QR, WhatsApp u otros canales), enviar campañas y consultar analítica.`,
        'Podemos mejorar, cambiar o retirar funciones. Si un cambio elimina una función esencial de tu plan de pago, te avisaremos con anticipación razonable.',
        'Apple Wallet y Google Wallet son servicios de terceros. Su disponibilidad, diseño final y reglas dependen de Apple y Google; no controlamos cambios que ellos hagan.',
      ],
    },
    {
      id: 'cuenta',
      title: '3. Tu cuenta',
      blocks: [
        { list: [
          'Debes proporcionar información veraz y mantenerla actualizada.',
          'Eres responsable de la confidencialidad de tus credenciales y de toda actividad hecha desde tu cuenta y por los miembros de tu equipo.',
          'Avísanos de inmediato si sospechas un acceso no autorizado.',
          'Debes ser mayor de edad y tener capacidad legal para contratar.',
        ] },
      ],
    },
    {
      id: 'planes',
      title: '4. Planes, prueba gratuita y pagos',
      blocks: [
        `Las cuentas nuevas pueden incluir una prueba gratuita de ${TRIAL_DAYS} días. Al terminar, el servicio continúa según el plan que elijas; algunas funciones pueden limitarse si no contratas un plan.`,
        'Los planes de pago se cobran por adelantado de forma recurrente (mensual o según el plan) mediante nuestro procesador de pagos (Stripe). No almacenamos los datos completos de tu tarjeta.',
        `Los precios se muestran en la sección de facturación e incluyen o desglosan impuestos según corresponda. Podemos cambiar precios avisándote con al menos ${PRICE_CHANGE_NOTICE_DAYS} días de anticipación; el cambio aplica a partir del siguiente periodo.`,
        'Puedes cancelar en cualquier momento; la cancelación surte efecto al final del periodo pagado y no genera reembolsos proporcionales, salvo que la ley aplicable disponga otra cosa.',
        'Si un pago falla, podemos suspender funciones de pago hasta regularizarlo.',
      ],
    },
    {
      id: 'uso',
      title: '5. Uso aceptable',
      blocks: [
        'No puedes usar la plataforma para:',
        { list: [
          'Enviar mensajes no solicitados (spam) o contactar a personas que no dieron su consentimiento.',
          'Ofrecer productos o servicios ilegales, engañosos o que infrinjan derechos de terceros.',
          'Suplantar a otra marca o usar logotipos sin autorización.',
          'Intentar vulnerar la seguridad, hacer ingeniería inversa o sobrecargar el servicio.',
          'Revender el servicio sin un acuerdo por escrito con nosotros.',
        ] },
        'Podemos suspender cuentas que incumplan estas reglas, de ser posible con aviso previo.',
      ],
    },
    {
      id: 'datos-clientes',
      title: '6. Datos de tus clientes',
      blocks: [
        `Respecto de los datos personales de tus clientes (nombre, teléfono, correo, foto, historial de visitas), tú eres el responsable y ${E.brand} actúa como encargado: los tratamos solo para prestarte el servicio y conforme a tus instrucciones.`,
        'Te comprometes a:',
        { list: [
          'Contar con tu propio aviso de privacidad y con el consentimiento de tus clientes cuando la ley lo requiera.',
          'Obtener el consentimiento necesario antes de enviarles mensajes por WhatsApp, SMS o correo.',
          'Atender las solicitudes de acceso, rectificación, cancelación u oposición de tus clientes; te apoyaremos en lo que esté a nuestro alcance.',
        ] },
        `Nuestro tratamiento de datos se describe en el Aviso de Privacidad, que forma parte de estos términos.`,
      ],
    },
    {
      id: 'whatsapp',
      title: '7. Envíos por WhatsApp',
      blocks: [
        `La función de WhatsApp conecta el número del Negocio mediante la vinculación de dispositivos de WhatsApp. No es la API oficial de WhatsApp Business, por lo que WhatsApp (Meta) podría limitar o bloquear el número si detecta envíos masivos o reportes.`,
        `Tú decides si usarla, eres responsable del contenido y destinatarios de los mensajes y asumes el riesgo de restricciones sobre tu número. ${E.brand} no se hace responsable por bloqueos o suspensiones impuestas por WhatsApp. Como alternativa puedes compartir el pase con el QR de descarga.`,
      ],
    },
    {
      id: 'propiedad',
      title: '8. Propiedad intelectual',
      blocks: [
        `La plataforma, su código, diseño y marca pertenecen a ${E.brand} o a sus licenciantes. Te otorgamos un derecho limitado, no exclusivo e intransferible para usarla mientras tu cuenta esté vigente.`,
        `Tú conservas los derechos sobre tu marca, logotipos y contenidos. Nos autorizas a usarlos solo para generar tus pases y prestar el servicio.`,
      ],
    },
    {
      id: 'soporte',
      title: '9. Soporte y acceso del equipo de Tribo',
      blocks: [
        `Para ayudarte, personal autorizado de ${E.brand} puede acceder a tu cuenta en modo soporte. Cada acceso queda registrado y puedes desactivar este permiso desde Ajustes → Soporte Tribo.`,
      ],
    },
    {
      id: 'disponibilidad',
      title: '10. Disponibilidad y responsabilidad',
      blocks: [
        'Trabajamos para mantener el servicio disponible y seguro, pero se ofrece "tal cual" y puede tener interrupciones por mantenimiento, fallas de terceros (Apple, Google, WhatsApp, proveedores de nube) o causas de fuerza mayor.',
        `En la medida permitida por la ley, ${E.brand} no será responsable por daños indirectos, lucro cesante o pérdida de datos derivados del uso del servicio, y su responsabilidad total se limita al monto que hayas pagado en los ${LIABILITY_CAP_MONTHS} meses anteriores al hecho que la origine.`,
      ],
    },
    {
      id: 'terminacion',
      title: '11. Cancelación y terminación',
      blocks: [
        'Puedes dejar de usar el servicio y cancelar tu plan cuando quieras.',
        `Al terminar la relación, conservaremos los datos de tu cuenta durante ${DATA_RETENTION_AFTER_CANCEL_DAYS} días para que puedas exportarlos; después los eliminaremos o anonimizaremos, salvo lo que debamos conservar por obligación legal (por ejemplo, información fiscal).`,
        'Los pases ya instalados en los teléfonos de tus clientes pueden dejar de actualizarse al terminar el servicio.',
      ],
    },
    {
      id: 'cambios',
      title: '12. Cambios a estos términos',
      blocks: [
        'Podemos actualizar estos términos. Publicaremos la nueva versión con su fecha y, si el cambio es relevante, te avisaremos por correo o dentro de la plataforma. Seguir usando el servicio después de la fecha de vigencia implica la aceptación de la nueva versión.',
      ],
    },
    {
      id: 'ley',
      title: '13. Ley aplicable y contacto',
      blocks: [
        `Estos términos se rigen por las leyes de los Estados Unidos Mexicanos. Para cualquier controversia, las partes se someten a los tribunales competentes de ${E.jurisdiction}, renunciando a cualquier otro fuero que pudiera corresponderles.`,
        `Contacto: ${E.supportEmail} · ${E.website}`,
      ],
    },
  ],
}
