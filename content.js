/* ============================================================================
   OBSERION: ALL BUSINESS DETAILS IN ONE PLACE

   How to fill it in
   1. Replace the text between the quotes. Keep the quotes and the commas.
   2. { sr: '...', en: '...' } means the Serbian and the English version.
   3. Anything still written in [SQUARE BRACKETS], or left empty as '', is hidden
      from visitors, together with its label. Nothing unfinished is ever shown.

   How to see what is still missing
   Open index.html or sr.html from this folder on your computer (double-click).
   Missing details then appear with a yellow dashed outline. On the public website
   they are hidden. To see your local copy the way visitors do, add ?live to the address.

   This file is public, like every file of a website. Do not put passwords or keys here.
   ============================================================================ */
window.OBSERION_CONTENT = {

  company: {
    email: 'info@obserion.com',
    city: { sr: 'Beograd, Srbija', en: 'Belgrade, Serbia' },

    /* shown in the footer and in the contact section */
    address: '[BUSINESS ADDRESS]',
    legalName: '[REGISTERED COMPANY NAME]',
    registrationNumber: '[COMPANY REGISTRATION NUMBER]',   /* matični broj */
    taxId: '[TAX ID]',                                     /* PIB */

    /* two or three sentences: when and why Obserion was started */
    background: { sr: '[COMPANY BACKGROUND]', en: '[COMPANY BACKGROUND]' }
  },

  /* the "Engineering-led cybersecurity" section on the homepage */
  founder: {
    name: '[FOUNDER NAME]',
    role: { sr: '[FOUNDER ROLE]', en: '[FOUNDER ROLE]' },
    intro: { sr: '[FOUNDER INTRODUCTION]', en: '[FOUNDER INTRODUCTION]' },

    /* one line per job or project type; add as many lines as you need */
    experience: [
      { sr: '[PROFESSIONAL EXPERIENCE]', en: '[PROFESSIONAL EXPERIENCE]' }
    ],

    /* only certifications that are held and valid, for example 'Name of certification, year' */
    certifications: [
      '[RELEVANT CERTIFICATIONS]'
    ]
  },

  /* SLA and support, shown under Pricing and on the monitoring page */
  support: {
    hours: { sr: '[SUPPORT HOURS]', en: '[SUPPORT HOURS]' },                               /* e.g. 'radnim danima 9-17h' */
    reviewFrequency: { sr: '[REVIEWS PER BUSINESS DAY]', en: '[REVIEWS PER BUSINESS DAY]' }, /* e.g. 'dva puta dnevno' */
    criticalResponse: { sr: '[CRITICAL ALERT RESPONSE TIME]', en: '[CRITICAL ALERT RESPONSE TIME]' },
    escalationContact: { sr: '[ESCALATION CONTACT OR CHANNEL]', en: '[ESCALATION CONTACT OR CHANNEL]' },
    replyTime: { sr: '[REPLY TIME FOR NEW INQUIRIES]', en: '[REPLY TIME FOR NEW INQUIRIES]' } /* next to the contact form */
  },

  /* details missing on the three service pages */
  services: {
    assessments: {
      price: { sr: '[ASSESSMENT PRICE]', en: '[ASSESSMENT PRICE]' },
      duration: { sr: '[ASSESSMENT DURATION]', en: '[ASSESSMENT DURATION]' },
      reportFormat: { sr: '[ASSESSMENT REPORT FORMAT]', en: '[ASSESSMENT REPORT FORMAT]' },
      method: { sr: '[TOOLS AND METHOD USED]', en: '[TOOLS AND METHOD USED]' }
    },
    network: {
      price: { sr: '[NETWORK SERVICES PRICE]', en: '[NETWORK SERVICES PRICE]' },
      duration: { sr: '[TYPICAL PROJECT DURATION]', en: '[TYPICAL PROJECT DURATION]' },
      models: { sr: '[SUPPORTED FIREWALL MODELS]', en: '[SUPPORTED FIREWALL MODELS]' },
      support: { sr: '[SUPPORT AFTER HANDOVER]', en: '[SUPPORT AFTER HANDOVER]' }
    }
  },

  /* Only real statements, published with the person's permission. */
  testimonials: [
    {
      name: 'Adrian Dunbar',
      role: { sr: 'Osnivač, Resolute SA Pirot', en: 'Founder, Resolute SA Pirot' },
      quote: {
        sr: '„Rad i saradnja sa Lazarom su pravo zadovoljstvo. Problemima pristupa sa punom posvećenošću. Izuzetno je vredan i usmeren na cilj.“',
        en: '“Managing and working with Lazar has been a pleasure. He gives it his all when dealing with problems. Very goal driven and hard working individual.”'
      }
    },
    {
      name: 'Frank Raa',
      role: { sr: 'Osnivač, Netkey Security', en: 'Founder, Netkey Security' },
      quote: {
        sr: '„Lazar je izuzetno sposoban bezbednosni inženjer sa dubokim poznavanjem Fortinet tehnologija. Brzo razume složene probleme i za svaki nudi odgovarajuće rešenje.“',
        en: '“Lazar is a highly capable Security Engineer with deep Fortinet expertise. He is quick to understand complex issues and offer a suitable solution for any problem.”'
      }
    }
  ],

  /* Real customer projects only. Copy the block between { and } to add another one. */
  caseStudies: [
    {
      title: { sr: '[CASE STUDY TITLE]', en: '[CASE STUDY TITLE]' },
      problem: { sr: '[CUSTOMER AND PROBLEM]', en: '[CUSTOMER AND PROBLEM]' },
      work: { sr: '[WHAT OBSERION DID]', en: '[WHAT OBSERION DID]' },
      outcome: { sr: '[RESULT CONFIRMED BY THE CUSTOMER]', en: '[RESULT CONFIRMED BY THE CUSTOMER]' }
    }
  ],

  /* Measured results only, with what was measured and over what period. */
  results: [
    {
      value: '[RESULT]',
      label: { sr: '[WHAT WAS MEASURED, AND WHEN]', en: '[WHAT WAS MEASURED, AND WHEN]' }
    }
  ]
};
