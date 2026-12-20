import { EXISTING_SUPPORTER_NOTICE, LIFETIME_PRICE_NOTICE, MEMBERSHIP_RECORD_NOTICE } from './membership-offer.js'
import { CONTACT_EMAIL } from './contact.js'

const email = (subject) => 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent(subject)

export const information = {
  '/privacy': {
    title: 'Privacy',
    description: 'Find out where your progress is saved, what we count and how to ask about your information.',
    sections: [
      ['Your progress stays in this browser', 'We save lesson progress, practice results and preferences on this device. Another browser or phone will not automatically pick up where you left off. Clearing site data for leafakatonga.org removes these local records, including your progress.'],
      ['Visits and dictionary searches', 'GitHub Pages serves this site. We use GoatCounter for cookieless statistics about page visits, lesson starts and book downloads. When the dictionary finds no match, we may send the words you typed to GoatCounter to help us fill gaps. We filter these searches first. Please keep personal details out of searches.'],
      ['Corrections and email', 'Web3Forms forwards your report to us, including any name and email you provide. We use your email to reply. Leave your name blank if you prefer to stay anonymous on the Roll of Keepers.', 'Report a mistake', '/report'],
      ['Payments', 'Buy Me a Coffee handles checkout and keeps the payment record. We use the checkout email and purchase details to check membership. Please never send card details by email.'],
      ['Questions or removal requests', 'To ask about a report, a public credit or a membership record, email us. Clearing browser data does not remove information already sent to us or held by other services.', CONTACT_EMAIL, email('Privacy enquiry')],
    ],
  },
  '/terms': {
    title: 'Course and membership terms',
    description: 'What stays free, what Lifetime membership includes and how to get help with a payment.',
    sections: [
      ['Free access', 'All 52 lessons are open during the free preview. The complete book in PDF and EPUB, including updates, stays free. Dictionary search and definitions stay free too.', 'Get the book', '/help'],
      ['Lifetime membership', LIFETIME_PRICE_NOTICE + ' Once the website moves to paid access, your one payment covers lifetime membership, including the audio. There are no renewals. A general donation does not include membership.', 'See the membership offer', '/support'],
      ['Your payment record', MEMBERSHIP_RECORD_NOTICE + ' ' + EXISTING_SUPPORTER_NOTICE],
      ['Changed your email?', 'Write from your current address with your checkout email and approximate payment date. Keep your receipt handy. Please leave out card details.', 'Get membership help', '/contact'],
      ['Refund enquiries', 'If you have a question about a payment or want to request a refund, email us with your purchase date and checkout email.', CONTACT_EMAIL, email('Payment enquiry')],
      ['Using the course', 'You can download the book and work through it offline. For questions about reproducing the material or using it in a class, please get in touch.', 'Contact us', '/contact'],
    ],
  },
  '/contact': {
    title: 'Contact us',
    description: 'Reach Andrew about the course, a correction, a membership payment or a problem with the website.',
    sections: [
      ['Ask Andrew', 'For general questions about Lea Faka-Tonga, email Andrew directly.', CONTACT_EMAIL, email('Course enquiry')],
      ['Found a mistake?', 'Tell us which lesson or page you were reading and what needs checking. You can send a correction without giving your name.', 'Report a mistake', '/report'],
      ['Membership help', 'For help finding a payment, include the email used at checkout and the approximate date. Never send a password or card number.', 'Email about membership', email('Membership help')],
      ['Website problems', 'Tell us which page you were on, what happened and which device and browser you used.', 'Email about a technical problem', email('Website help')],
    ],
  },
}
