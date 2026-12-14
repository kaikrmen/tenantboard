import type { Role, Status } from '../../shared/contract.js';

export const demoWorkspaceNames = ['Harbour Bakery', 'Northlight Cinema', 'Fern Street Clinic'];

export const demoUsers: Record<Role, string> = {
  viewer: 'Vera Lind',
  editor: 'Emil Osei',
  admin: 'Ada Moreno',
};

type SeedCard = [status: Status, title: string, description: string];

export const demoBoards: { name: string; cards: SeedCard[] }[] = [
  {
    name: 'Website relaunch',
    cards: [
      [
        'backlog',
        'Write the accessibility statement',
        'Cover keyboard use, contrast and how to report a problem.',
      ],
      ['backlog', 'Compress the photo gallery', 'The page loads 14 MB of images on a phone.'],
      ['backlog', 'Add opening hours to search results', ''],
      ['doing', 'Rebuild the booking form', 'Keep what people typed when the network fails.'],
      ['doing', 'Move the old blog posts', '38 posts. Redirect every old address.'],
      ['review', 'New colour palette', 'Check contrast on buttons and links.'],
      ['done', 'Pick a hosting plan', ''],
      ['done', 'Interview five regular customers', 'Notes are in the shared folder.'],
    ],
  },
  {
    name: 'Winter event',
    cards: [
      ['backlog', 'Order printed programmes', 'The printer needs ten working days.'],
      ['backlog', 'Ask the neighbours about noise', ''],
      ['doing', 'Confirm the sound technician', 'Waiting for a quote.'],
      ['review', 'Poster text in two languages', ''],
      ['done', 'Book the main room', ''],
    ],
  },
];
