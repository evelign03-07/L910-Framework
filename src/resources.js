module.exports = [
  {
    name: 'pools',
    file: 'pools.json',
    schema: {
      name: 'string',
      capacity: 'number',
      heated: 'boolean',
      openedAt: 'date',
      lanes: 'array'
    }
  },
  {
    name: 'swimmers',
    file: 'swimmers.json',
    schema: {
      fullName: 'string',
      age: 'number',
      hasSubscription: 'boolean',
      lastVisit: 'date',
      swimStyles: 'array'
    }
  },
  {
    name: 'concerts',
    file: 'concerts.json',
    schema: {
      title: 'string',
      ticketPrice: 'number',
      soldOut: 'boolean',
      date: 'date',
      artists: 'array'
    }
  },
  {
    name: 'artists',
    file: 'artists.json',
    schema: {
      name: 'string',
      age: 'number',
      isActive: 'boolean',
      debutDate: 'date',
      genres: 'array'
    }
  },
  {
    name: 'plays',
    file: 'plays.json',
    schema: {
      title: 'string',
      durationMinutes: 'number',
      isPremiere: 'boolean',
      showDate: 'date',
      cast: 'array'
    }
  },
  {
    name: 'actors',
    file: 'actors.json',
    schema: {
      fullName: 'string',
      experienceYears: 'number',
      inTroupe: 'boolean',
      birthDate: 'date',
      roles: 'array'
    }
  }
];
