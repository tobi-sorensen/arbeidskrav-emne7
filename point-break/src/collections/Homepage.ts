import { CollectionConfig } from 'payload';

const Homepage: CollectionConfig = {
  slug: 'homepage',
  labels: {
    singular: 'Forsideinnstillinger',
    plural: 'Forsideinnstillinger',
  },
  admin: {
    useAsTitle: 'title',
    description: 'Hero-innhold for forsiden. Lag kun ett dokument her.',
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'title',
      label: 'Hovedtittel',
      type: 'text',
      required: true,
      admin: { description: 'Hovedoverskrift i hero-seksjonen' },
    },
    {
      name: 'subtitle',
      label: 'Undertittel / ingress',
      type: 'textarea',
      required: false,
      admin: { description: 'Kort beskrivelse under tittel' },
    },
    {
      name: 'heroImage',
      label: 'Hero-bilde',
      type: 'upload',
      relationTo: 'media',
      required: false,
      admin: { description: 'Stort bilde som vises i hero (valgfritt)' },
    },
    {
      name: 'ctaText',
      label: 'Knappetekst (CTA)',
      type: 'text',
      required: false,
    },
    {
      name: 'ctaLink',
      label: 'Knappelink (CTA)',
      type: 'text',
      required: false,
      admin: { description: 'Intern lenke, f.eks. /kontakt eller /admin' },
    },
    {
      name: 'overlayDarkness',
      label: 'Overlay (0–1)',
      type: 'number',
      min: 0,
      max: 1,
      defaultValue: 0.35,
      admin: { description: 'Hvor mørk overlay over bildet skal være (0 = ingen, 1 = helt svart)' },
    },
  ],
};

export default Homepage;