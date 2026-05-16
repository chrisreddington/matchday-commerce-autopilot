import type { TournamentMatch, TournamentMetadata, TournamentTeam } from "./tournament";

export const teams = [
  {
    "code": "CAN",
    "name": "Canada",
    "group": "B",
    "confederation": "CONCACAF"
  },
  {
    "code": "MEX",
    "name": "Mexico",
    "group": "A",
    "confederation": "CONCACAF"
  },
  {
    "code": "USA",
    "name": "USA",
    "group": "D",
    "confederation": "CONCACAF"
  },
  {
    "code": "AUS",
    "name": "Australia",
    "group": "D",
    "confederation": "AFC"
  },
  {
    "code": "IRQ",
    "name": "Iraq",
    "group": "I",
    "confederation": "AFC"
  },
  {
    "code": "IRN",
    "name": "IR Iran",
    "group": "G",
    "confederation": "AFC"
  },
  {
    "code": "JPN",
    "name": "Japan",
    "group": "F",
    "confederation": "AFC"
  },
  {
    "code": "JOR",
    "name": "Jordan",
    "group": "J",
    "confederation": "AFC"
  },
  {
    "code": "KOR",
    "name": "Korea Republic",
    "group": "A",
    "confederation": "AFC"
  },
  {
    "code": "QAT",
    "name": "Qatar",
    "group": "B",
    "confederation": "AFC"
  },
  {
    "code": "KSA",
    "name": "Saudi Arabia",
    "group": "H",
    "confederation": "AFC"
  },
  {
    "code": "UZB",
    "name": "Uzbekistan",
    "group": "K",
    "confederation": "AFC"
  },
  {
    "code": "ALG",
    "name": "Algeria",
    "group": "J",
    "confederation": "CAF"
  },
  {
    "code": "CPV",
    "name": "Cabo Verde",
    "group": "H",
    "confederation": "CAF"
  },
  {
    "code": "COD",
    "name": "Congo DR",
    "group": "K",
    "confederation": "CAF"
  },
  {
    "code": "CIV",
    "name": "Côte d'Ivoire",
    "group": "E",
    "confederation": "CAF"
  },
  {
    "code": "EGY",
    "name": "Egypt",
    "group": "G",
    "confederation": "CAF"
  },
  {
    "code": "GHA",
    "name": "Ghana",
    "group": "L",
    "confederation": "CAF"
  },
  {
    "code": "MAR",
    "name": "Morocco",
    "group": "C",
    "confederation": "CAF"
  },
  {
    "code": "SEN",
    "name": "Senegal",
    "group": "I",
    "confederation": "CAF"
  },
  {
    "code": "RSA",
    "name": "South Africa",
    "group": "A",
    "confederation": "CAF"
  },
  {
    "code": "TUN",
    "name": "Tunisia",
    "group": "F",
    "confederation": "CAF"
  },
  {
    "code": "CUW",
    "name": "Curaçao",
    "group": "E",
    "confederation": "CONCACAF"
  },
  {
    "code": "HAI",
    "name": "Haiti",
    "group": "C",
    "confederation": "CONCACAF"
  },
  {
    "code": "PAN",
    "name": "Panama",
    "group": "L",
    "confederation": "CONCACAF"
  },
  {
    "code": "ARG",
    "name": "Argentina",
    "group": "J",
    "confederation": "CONMEBOL"
  },
  {
    "code": "BRA",
    "name": "Brazil",
    "group": "C",
    "confederation": "CONMEBOL"
  },
  {
    "code": "COL",
    "name": "Colombia",
    "group": "K",
    "confederation": "CONMEBOL"
  },
  {
    "code": "ECU",
    "name": "Ecuador",
    "group": "E",
    "confederation": "CONMEBOL"
  },
  {
    "code": "PAR",
    "name": "Paraguay",
    "group": "D",
    "confederation": "CONMEBOL"
  },
  {
    "code": "URU",
    "name": "Uruguay",
    "group": "H",
    "confederation": "CONMEBOL"
  },
  {
    "code": "NZL",
    "name": "New Zealand",
    "group": "G",
    "confederation": "OFC"
  },
  {
    "code": "AUT",
    "name": "Austria",
    "group": "J",
    "confederation": "UEFA"
  },
  {
    "code": "BEL",
    "name": "Belgium",
    "group": "G",
    "confederation": "UEFA"
  },
  {
    "code": "BIH",
    "name": "Bosnia and Herzegovina",
    "group": "B",
    "confederation": "UEFA"
  },
  {
    "code": "CRO",
    "name": "Croatia",
    "group": "L",
    "confederation": "UEFA"
  },
  {
    "code": "CZE",
    "name": "Czechia",
    "group": "A",
    "confederation": "UEFA"
  },
  {
    "code": "ENG",
    "name": "England",
    "group": "L",
    "confederation": "UEFA"
  },
  {
    "code": "FRA",
    "name": "France",
    "group": "I",
    "confederation": "UEFA"
  },
  {
    "code": "GER",
    "name": "Germany",
    "group": "E",
    "confederation": "UEFA"
  },
  {
    "code": "NED",
    "name": "Netherlands",
    "group": "F",
    "confederation": "UEFA"
  },
  {
    "code": "NOR",
    "name": "Norway",
    "group": "I",
    "confederation": "UEFA"
  },
  {
    "code": "POR",
    "name": "Portugal",
    "group": "K",
    "confederation": "UEFA"
  },
  {
    "code": "SCO",
    "name": "Scotland",
    "group": "C",
    "confederation": "UEFA"
  },
  {
    "code": "ESP",
    "name": "Spain",
    "group": "H",
    "confederation": "UEFA"
  },
  {
    "code": "SWE",
    "name": "Sweden",
    "group": "F",
    "confederation": "UEFA"
  },
  {
    "code": "SUI",
    "name": "Switzerland",
    "group": "B",
    "confederation": "UEFA"
  },
  {
    "code": "TUR",
    "name": "Türkiye",
    "group": "D",
    "confederation": "UEFA"
  }
] as const satisfies readonly TournamentTeam[];

export const matches = [
  {
    "id": "400021443",
    "matchNumber": 1,
    "stage": "First Stage",
    "group": "A",
    "homeTeamCode": "MEX",
    "homeTeamName": "Mexico",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "RSA",
    "awayTeamName": "South Africa",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-11T19:00:00Z",
    "venue": {
      "name": "Mexico City Stadium",
      "city": "Mexico City",
      "country": "Mexico",
      "countryCode": "MEX",
      "timeZone": "America/Mexico_City",
      "localKickoff": "2026-06-11T13:00:00"
    }
  },
  {
    "id": "400021441",
    "matchNumber": 2,
    "stage": "First Stage",
    "group": "A",
    "homeTeamCode": "KOR",
    "homeTeamName": "Korea Republic",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "CZE",
    "awayTeamName": "Czechia",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-12T02:00:00Z",
    "venue": {
      "name": "Guadalajara Stadium",
      "city": "Guadalajara",
      "country": "Mexico",
      "countryCode": "MEX",
      "timeZone": "America/Mexico_City",
      "localKickoff": "2026-06-11T20:00:00"
    }
  },
  {
    "id": "400021449",
    "matchNumber": 3,
    "stage": "First Stage",
    "group": "B",
    "homeTeamCode": "CAN",
    "homeTeamName": "Canada",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "BIH",
    "awayTeamName": "Bosnia and Herzegovina",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-12T19:00:00Z",
    "venue": {
      "name": "Toronto Stadium",
      "city": "Toronto",
      "country": "Canada",
      "countryCode": "CAN",
      "timeZone": "America/Toronto",
      "localKickoff": "2026-06-12T15:00:00"
    }
  },
  {
    "id": "400021458",
    "matchNumber": 4,
    "stage": "First Stage",
    "group": "D",
    "homeTeamCode": "USA",
    "homeTeamName": "USA",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "PAR",
    "awayTeamName": "Paraguay",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-13T01:00:00Z",
    "venue": {
      "name": "Los Angeles Stadium",
      "city": "Los Angeles",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-06-12T18:00:00"
    }
  },
  {
    "id": "400021453",
    "matchNumber": 5,
    "stage": "First Stage",
    "group": "C",
    "homeTeamCode": "HAI",
    "homeTeamName": "Haiti",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "SCO",
    "awayTeamName": "Scotland",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-14T01:00:00Z",
    "venue": {
      "name": "Boston Stadium",
      "city": "Boston",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-13T21:00:00"
    }
  },
  {
    "id": "400021463",
    "matchNumber": 6,
    "stage": "First Stage",
    "group": "D",
    "homeTeamCode": "AUS",
    "homeTeamName": "Australia",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "TUR",
    "awayTeamName": "Türkiye",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-14T04:00:00Z",
    "venue": {
      "name": "BC Place Vancouver",
      "city": "Vancouver",
      "country": "Canada",
      "countryCode": "CAN",
      "timeZone": "America/Vancouver",
      "localKickoff": "2026-06-13T21:00:00"
    }
  },
  {
    "id": "400021456",
    "matchNumber": 7,
    "stage": "First Stage",
    "group": "C",
    "homeTeamCode": "BRA",
    "homeTeamName": "Brazil",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "MAR",
    "awayTeamName": "Morocco",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-13T22:00:00Z",
    "venue": {
      "name": "New York/New Jersey Stadium",
      "city": "New York",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-13T18:00:00"
    }
  },
  {
    "id": "400021447",
    "matchNumber": 8,
    "stage": "First Stage",
    "group": "B",
    "homeTeamCode": "QAT",
    "homeTeamName": "Qatar",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "SUI",
    "awayTeamName": "Switzerland",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-13T19:00:00Z",
    "venue": {
      "name": "San Francisco Bay Area Stadium",
      "city": "San Francisco Bay Area",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-06-13T12:00:00"
    }
  },
  {
    "id": "400021467",
    "matchNumber": 9,
    "stage": "First Stage",
    "group": "E",
    "homeTeamCode": "CIV",
    "homeTeamName": "Côte d'Ivoire",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "ECU",
    "awayTeamName": "Ecuador",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-14T23:00:00Z",
    "venue": {
      "name": "Philadelphia Stadium",
      "city": "Philadelphia",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-14T19:00:00"
    }
  },
  {
    "id": "400021464",
    "matchNumber": 10,
    "stage": "First Stage",
    "group": "E",
    "homeTeamCode": "GER",
    "homeTeamName": "Germany",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "CUW",
    "awayTeamName": "Curaçao",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-14T17:00:00Z",
    "venue": {
      "name": "Houston Stadium",
      "city": "Houston",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-06-14T12:00:00"
    }
  },
  {
    "id": "400021470",
    "matchNumber": 11,
    "stage": "First Stage",
    "group": "F",
    "homeTeamCode": "NED",
    "homeTeamName": "Netherlands",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "JPN",
    "awayTeamName": "Japan",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-14T20:00:00Z",
    "venue": {
      "name": "Dallas Stadium",
      "city": "Dallas",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-06-14T15:00:00"
    }
  },
  {
    "id": "400021474",
    "matchNumber": 12,
    "stage": "First Stage",
    "group": "F",
    "homeTeamCode": "SWE",
    "homeTeamName": "Sweden",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "TUN",
    "awayTeamName": "Tunisia",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-15T02:00:00Z",
    "venue": {
      "name": "Monterrey Stadium",
      "city": "Monterrey",
      "country": "Mexico",
      "countryCode": "MEX",
      "timeZone": "America/Monterrey",
      "localKickoff": "2026-06-14T20:00:00"
    }
  },
  {
    "id": "400021486",
    "matchNumber": 13,
    "stage": "First Stage",
    "group": "H",
    "homeTeamCode": "KSA",
    "homeTeamName": "Saudi Arabia",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "URU",
    "awayTeamName": "Uruguay",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-15T22:00:00Z",
    "venue": {
      "name": "Miami Stadium",
      "city": "Miami",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-15T18:00:00"
    }
  },
  {
    "id": "400021482",
    "matchNumber": 14,
    "stage": "First Stage",
    "group": "H",
    "homeTeamCode": "ESP",
    "homeTeamName": "Spain",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "CPV",
    "awayTeamName": "Cabo Verde",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-15T16:00:00Z",
    "venue": {
      "name": "Atlanta Stadium",
      "city": "Atlanta",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-15T12:00:00"
    }
  },
  {
    "id": "400021476",
    "matchNumber": 15,
    "stage": "First Stage",
    "group": "G",
    "homeTeamCode": "IRN",
    "homeTeamName": "IR Iran",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "NZL",
    "awayTeamName": "New Zealand",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-16T01:00:00Z",
    "venue": {
      "name": "Los Angeles Stadium",
      "city": "Los Angeles",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-06-15T18:00:00"
    }
  },
  {
    "id": "400021478",
    "matchNumber": 16,
    "stage": "First Stage",
    "group": "G",
    "homeTeamCode": "BEL",
    "homeTeamName": "Belgium",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "EGY",
    "awayTeamName": "Egypt",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-15T19:00:00Z",
    "venue": {
      "name": "Seattle Stadium",
      "city": "Seattle",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-06-15T12:00:00"
    }
  },
  {
    "id": "400021490",
    "matchNumber": 17,
    "stage": "First Stage",
    "group": "I",
    "homeTeamCode": "FRA",
    "homeTeamName": "France",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "SEN",
    "awayTeamName": "Senegal",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-16T19:00:00Z",
    "venue": {
      "name": "New York/New Jersey Stadium",
      "city": "New York",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-16T15:00:00"
    }
  },
  {
    "id": "400021488",
    "matchNumber": 18,
    "stage": "First Stage",
    "group": "I",
    "homeTeamCode": "IRQ",
    "homeTeamName": "Iraq",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "NOR",
    "awayTeamName": "Norway",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-16T22:00:00Z",
    "venue": {
      "name": "Boston Stadium",
      "city": "Boston",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-16T18:00:00"
    }
  },
  {
    "id": "400021496",
    "matchNumber": 19,
    "stage": "First Stage",
    "group": "J",
    "homeTeamCode": "ARG",
    "homeTeamName": "Argentina",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "ALG",
    "awayTeamName": "Algeria",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-17T01:00:00Z",
    "venue": {
      "name": "Kansas City Stadium",
      "city": "Kansas City",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-06-16T20:00:00"
    }
  },
  {
    "id": "400021498",
    "matchNumber": 20,
    "stage": "First Stage",
    "group": "J",
    "homeTeamCode": "AUT",
    "homeTeamName": "Austria",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "JOR",
    "awayTeamName": "Jordan",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-17T04:00:00Z",
    "venue": {
      "name": "San Francisco Bay Area Stadium",
      "city": "San Francisco Bay Area",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-06-16T21:00:00"
    }
  },
  {
    "id": "400021510",
    "matchNumber": 21,
    "stage": "First Stage",
    "group": "L",
    "homeTeamCode": "GHA",
    "homeTeamName": "Ghana",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "PAN",
    "awayTeamName": "Panama",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-17T23:00:00Z",
    "venue": {
      "name": "Toronto Stadium",
      "city": "Toronto",
      "country": "Canada",
      "countryCode": "CAN",
      "timeZone": "America/Toronto",
      "localKickoff": "2026-06-17T19:00:00"
    }
  },
  {
    "id": "400021507",
    "matchNumber": 22,
    "stage": "First Stage",
    "group": "L",
    "homeTeamCode": "ENG",
    "homeTeamName": "England",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "CRO",
    "awayTeamName": "Croatia",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-17T20:00:00Z",
    "venue": {
      "name": "Dallas Stadium",
      "city": "Dallas",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-06-17T15:00:00"
    }
  },
  {
    "id": "400021502",
    "matchNumber": 23,
    "stage": "First Stage",
    "group": "K",
    "homeTeamCode": "POR",
    "homeTeamName": "Portugal",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "COD",
    "awayTeamName": "Congo DR",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-17T17:00:00Z",
    "venue": {
      "name": "Houston Stadium",
      "city": "Houston",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-06-17T12:00:00"
    }
  },
  {
    "id": "400021504",
    "matchNumber": 24,
    "stage": "First Stage",
    "group": "K",
    "homeTeamCode": "UZB",
    "homeTeamName": "Uzbekistan",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "COL",
    "awayTeamName": "Colombia",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-18T02:00:00Z",
    "venue": {
      "name": "Mexico City Stadium",
      "city": "Mexico City",
      "country": "Mexico",
      "countryCode": "MEX",
      "timeZone": "America/Mexico_City",
      "localKickoff": "2026-06-17T20:00:00"
    }
  },
  {
    "id": "400021440",
    "matchNumber": 25,
    "stage": "First Stage",
    "group": "A",
    "homeTeamCode": "CZE",
    "homeTeamName": "Czechia",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "RSA",
    "awayTeamName": "South Africa",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-18T16:00:00Z",
    "venue": {
      "name": "Atlanta Stadium",
      "city": "Atlanta",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-18T12:00:00"
    }
  },
  {
    "id": "400021446",
    "matchNumber": 26,
    "stage": "First Stage",
    "group": "B",
    "homeTeamCode": "SUI",
    "homeTeamName": "Switzerland",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "BIH",
    "awayTeamName": "Bosnia and Herzegovina",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-18T19:00:00Z",
    "venue": {
      "name": "Los Angeles Stadium",
      "city": "Los Angeles",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-06-18T12:00:00"
    }
  },
  {
    "id": "400021450",
    "matchNumber": 27,
    "stage": "First Stage",
    "group": "B",
    "homeTeamCode": "CAN",
    "homeTeamName": "Canada",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "QAT",
    "awayTeamName": "Qatar",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-18T22:00:00Z",
    "venue": {
      "name": "BC Place Vancouver",
      "city": "Vancouver",
      "country": "Canada",
      "countryCode": "CAN",
      "timeZone": "America/Vancouver",
      "localKickoff": "2026-06-18T15:00:00"
    }
  },
  {
    "id": "400021442",
    "matchNumber": 28,
    "stage": "First Stage",
    "group": "A",
    "homeTeamCode": "MEX",
    "homeTeamName": "Mexico",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "KOR",
    "awayTeamName": "Korea Republic",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-19T01:00:00Z",
    "venue": {
      "name": "Guadalajara Stadium",
      "city": "Guadalajara",
      "country": "Mexico",
      "countryCode": "MEX",
      "timeZone": "America/Mexico_City",
      "localKickoff": "2026-06-18T19:00:00"
    }
  },
  {
    "id": "400021457",
    "matchNumber": 29,
    "stage": "First Stage",
    "group": "C",
    "homeTeamCode": "BRA",
    "homeTeamName": "Brazil",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "HAI",
    "awayTeamName": "Haiti",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-20T00:30:00Z",
    "venue": {
      "name": "Philadelphia Stadium",
      "city": "Philadelphia",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-19T20:30:00"
    }
  },
  {
    "id": "400021454",
    "matchNumber": 30,
    "stage": "First Stage",
    "group": "C",
    "homeTeamCode": "SCO",
    "homeTeamName": "Scotland",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "MAR",
    "awayTeamName": "Morocco",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-19T22:00:00Z",
    "venue": {
      "name": "Boston Stadium",
      "city": "Boston",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-19T18:00:00"
    }
  },
  {
    "id": "400021460",
    "matchNumber": 31,
    "stage": "First Stage",
    "group": "D",
    "homeTeamCode": "TUR",
    "homeTeamName": "Türkiye",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "PAR",
    "awayTeamName": "Paraguay",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-20T03:00:00Z",
    "venue": {
      "name": "San Francisco Bay Area Stadium",
      "city": "San Francisco Bay Area",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-06-19T20:00:00"
    }
  },
  {
    "id": "400021462",
    "matchNumber": 32,
    "stage": "First Stage",
    "group": "D",
    "homeTeamCode": "USA",
    "homeTeamName": "USA",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "AUS",
    "awayTeamName": "Australia",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-19T19:00:00Z",
    "venue": {
      "name": "Seattle Stadium",
      "city": "Seattle",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-06-19T12:00:00"
    }
  },
  {
    "id": "400021469",
    "matchNumber": 33,
    "stage": "First Stage",
    "group": "E",
    "homeTeamCode": "GER",
    "homeTeamName": "Germany",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "CIV",
    "awayTeamName": "Côte d'Ivoire",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-20T20:00:00Z",
    "venue": {
      "name": "Toronto Stadium",
      "city": "Toronto",
      "country": "Canada",
      "countryCode": "CAN",
      "timeZone": "America/Toronto",
      "localKickoff": "2026-06-20T16:00:00"
    }
  },
  {
    "id": "400021465",
    "matchNumber": 34,
    "stage": "First Stage",
    "group": "E",
    "homeTeamCode": "ECU",
    "homeTeamName": "Ecuador",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "CUW",
    "awayTeamName": "Curaçao",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-21T00:00:00Z",
    "venue": {
      "name": "Kansas City Stadium",
      "city": "Kansas City",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-06-20T19:00:00"
    }
  },
  {
    "id": "400021472",
    "matchNumber": 35,
    "stage": "First Stage",
    "group": "F",
    "homeTeamCode": "NED",
    "homeTeamName": "Netherlands",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "SWE",
    "awayTeamName": "Sweden",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-20T17:00:00Z",
    "venue": {
      "name": "Houston Stadium",
      "city": "Houston",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-06-20T12:00:00"
    }
  },
  {
    "id": "400021475",
    "matchNumber": 36,
    "stage": "First Stage",
    "group": "F",
    "homeTeamCode": "TUN",
    "homeTeamName": "Tunisia",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "JPN",
    "awayTeamName": "Japan",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-21T04:00:00Z",
    "venue": {
      "name": "Monterrey Stadium",
      "city": "Monterrey",
      "country": "Mexico",
      "countryCode": "MEX",
      "timeZone": "America/Monterrey",
      "localKickoff": "2026-06-20T22:00:00"
    }
  },
  {
    "id": "400021487",
    "matchNumber": 37,
    "stage": "First Stage",
    "group": "H",
    "homeTeamCode": "URU",
    "homeTeamName": "Uruguay",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "CPV",
    "awayTeamName": "Cabo Verde",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-21T22:00:00Z",
    "venue": {
      "name": "Miami Stadium",
      "city": "Miami",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-21T18:00:00"
    }
  },
  {
    "id": "400021483",
    "matchNumber": 38,
    "stage": "First Stage",
    "group": "H",
    "homeTeamCode": "ESP",
    "homeTeamName": "Spain",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "KSA",
    "awayTeamName": "Saudi Arabia",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-21T16:00:00Z",
    "venue": {
      "name": "Atlanta Stadium",
      "city": "Atlanta",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-21T12:00:00"
    }
  },
  {
    "id": "400021477",
    "matchNumber": 39,
    "stage": "First Stage",
    "group": "G",
    "homeTeamCode": "BEL",
    "homeTeamName": "Belgium",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "IRN",
    "awayTeamName": "IR Iran",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-21T19:00:00Z",
    "venue": {
      "name": "Los Angeles Stadium",
      "city": "Los Angeles",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-06-21T12:00:00"
    }
  },
  {
    "id": "400021480",
    "matchNumber": 40,
    "stage": "First Stage",
    "group": "G",
    "homeTeamCode": "NZL",
    "homeTeamName": "New Zealand",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "EGY",
    "awayTeamName": "Egypt",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-22T01:00:00Z",
    "venue": {
      "name": "BC Place Vancouver",
      "city": "Vancouver",
      "country": "Canada",
      "countryCode": "CAN",
      "timeZone": "America/Vancouver",
      "localKickoff": "2026-06-21T18:00:00"
    }
  },
  {
    "id": "400021491",
    "matchNumber": 41,
    "stage": "First Stage",
    "group": "I",
    "homeTeamCode": "NOR",
    "homeTeamName": "Norway",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "SEN",
    "awayTeamName": "Senegal",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-23T00:00:00Z",
    "venue": {
      "name": "New York/New Jersey Stadium",
      "city": "New York",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-22T20:00:00"
    }
  },
  {
    "id": "400021492",
    "matchNumber": 42,
    "stage": "First Stage",
    "group": "I",
    "homeTeamCode": "FRA",
    "homeTeamName": "France",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "IRQ",
    "awayTeamName": "Iraq",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-22T21:00:00Z",
    "venue": {
      "name": "Philadelphia Stadium",
      "city": "Philadelphia",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-22T17:00:00"
    }
  },
  {
    "id": "400021494",
    "matchNumber": 43,
    "stage": "First Stage",
    "group": "J",
    "homeTeamCode": "ARG",
    "homeTeamName": "Argentina",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "AUT",
    "awayTeamName": "Austria",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-22T17:00:00Z",
    "venue": {
      "name": "Dallas Stadium",
      "city": "Dallas",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-06-22T12:00:00"
    }
  },
  {
    "id": "400021499",
    "matchNumber": 44,
    "stage": "First Stage",
    "group": "J",
    "homeTeamCode": "JOR",
    "homeTeamName": "Jordan",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "ALG",
    "awayTeamName": "Algeria",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-23T03:00:00Z",
    "venue": {
      "name": "San Francisco Bay Area Stadium",
      "city": "San Francisco Bay Area",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-06-22T20:00:00"
    }
  },
  {
    "id": "400021506",
    "matchNumber": 45,
    "stage": "First Stage",
    "group": "L",
    "homeTeamCode": "ENG",
    "homeTeamName": "England",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "GHA",
    "awayTeamName": "Ghana",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-23T20:00:00Z",
    "venue": {
      "name": "Boston Stadium",
      "city": "Boston",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-23T16:00:00"
    }
  },
  {
    "id": "400021511",
    "matchNumber": 46,
    "stage": "First Stage",
    "group": "L",
    "homeTeamCode": "PAN",
    "homeTeamName": "Panama",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "CRO",
    "awayTeamName": "Croatia",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-23T23:00:00Z",
    "venue": {
      "name": "Toronto Stadium",
      "city": "Toronto",
      "country": "Canada",
      "countryCode": "CAN",
      "timeZone": "America/Toronto",
      "localKickoff": "2026-06-23T19:00:00"
    }
  },
  {
    "id": "400021503",
    "matchNumber": 47,
    "stage": "First Stage",
    "group": "K",
    "homeTeamCode": "POR",
    "homeTeamName": "Portugal",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "UZB",
    "awayTeamName": "Uzbekistan",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-23T17:00:00Z",
    "venue": {
      "name": "Houston Stadium",
      "city": "Houston",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-06-23T12:00:00"
    }
  },
  {
    "id": "400021501",
    "matchNumber": 48,
    "stage": "First Stage",
    "group": "K",
    "homeTeamCode": "COL",
    "homeTeamName": "Colombia",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "COD",
    "awayTeamName": "Congo DR",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-24T02:00:00Z",
    "venue": {
      "name": "Guadalajara Stadium",
      "city": "Guadalajara",
      "country": "Mexico",
      "countryCode": "MEX",
      "timeZone": "America/Mexico_City",
      "localKickoff": "2026-06-23T20:00:00"
    }
  },
  {
    "id": "400021455",
    "matchNumber": 49,
    "stage": "First Stage",
    "group": "C",
    "homeTeamCode": "SCO",
    "homeTeamName": "Scotland",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "BRA",
    "awayTeamName": "Brazil",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-24T22:00:00Z",
    "venue": {
      "name": "Miami Stadium",
      "city": "Miami",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-24T18:00:00"
    }
  },
  {
    "id": "400021452",
    "matchNumber": 50,
    "stage": "First Stage",
    "group": "C",
    "homeTeamCode": "MAR",
    "homeTeamName": "Morocco",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "HAI",
    "awayTeamName": "Haiti",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-24T22:00:00Z",
    "venue": {
      "name": "Atlanta Stadium",
      "city": "Atlanta",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-24T18:00:00"
    }
  },
  {
    "id": "400021451",
    "matchNumber": 51,
    "stage": "First Stage",
    "group": "B",
    "homeTeamCode": "SUI",
    "homeTeamName": "Switzerland",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "CAN",
    "awayTeamName": "Canada",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-24T19:00:00Z",
    "venue": {
      "name": "BC Place Vancouver",
      "city": "Vancouver",
      "country": "Canada",
      "countryCode": "CAN",
      "timeZone": "America/Vancouver",
      "localKickoff": "2026-06-24T12:00:00"
    }
  },
  {
    "id": "400021448",
    "matchNumber": 52,
    "stage": "First Stage",
    "group": "B",
    "homeTeamCode": "BIH",
    "homeTeamName": "Bosnia and Herzegovina",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "QAT",
    "awayTeamName": "Qatar",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-24T19:00:00Z",
    "venue": {
      "name": "Seattle Stadium",
      "city": "Seattle",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-06-24T12:00:00"
    }
  },
  {
    "id": "400021444",
    "matchNumber": 53,
    "stage": "First Stage",
    "group": "A",
    "homeTeamCode": "CZE",
    "homeTeamName": "Czechia",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "MEX",
    "awayTeamName": "Mexico",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-25T01:00:00Z",
    "venue": {
      "name": "Mexico City Stadium",
      "city": "Mexico City",
      "country": "Mexico",
      "countryCode": "MEX",
      "timeZone": "America/Mexico_City",
      "localKickoff": "2026-06-24T19:00:00"
    }
  },
  {
    "id": "400021445",
    "matchNumber": 54,
    "stage": "First Stage",
    "group": "A",
    "homeTeamCode": "RSA",
    "homeTeamName": "South Africa",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "KOR",
    "awayTeamName": "Korea Republic",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-25T01:00:00Z",
    "venue": {
      "name": "Monterrey Stadium",
      "city": "Monterrey",
      "country": "Mexico",
      "countryCode": "MEX",
      "timeZone": "America/Monterrey",
      "localKickoff": "2026-06-24T19:00:00"
    }
  },
  {
    "id": "400021468",
    "matchNumber": 55,
    "stage": "First Stage",
    "group": "E",
    "homeTeamCode": "CUW",
    "homeTeamName": "Curaçao",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "CIV",
    "awayTeamName": "Côte d'Ivoire",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-25T20:00:00Z",
    "venue": {
      "name": "Philadelphia Stadium",
      "city": "Philadelphia",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-25T16:00:00"
    }
  },
  {
    "id": "400021466",
    "matchNumber": 56,
    "stage": "First Stage",
    "group": "E",
    "homeTeamCode": "ECU",
    "homeTeamName": "Ecuador",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "GER",
    "awayTeamName": "Germany",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-25T20:00:00Z",
    "venue": {
      "name": "New York/New Jersey Stadium",
      "city": "New York",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-25T16:00:00"
    }
  },
  {
    "id": "400021471",
    "matchNumber": 57,
    "stage": "First Stage",
    "group": "F",
    "homeTeamCode": "JPN",
    "homeTeamName": "Japan",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "SWE",
    "awayTeamName": "Sweden",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-25T23:00:00Z",
    "venue": {
      "name": "Dallas Stadium",
      "city": "Dallas",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-06-25T18:00:00"
    }
  },
  {
    "id": "400021473",
    "matchNumber": 58,
    "stage": "First Stage",
    "group": "F",
    "homeTeamCode": "TUN",
    "homeTeamName": "Tunisia",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "NED",
    "awayTeamName": "Netherlands",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-25T23:00:00Z",
    "venue": {
      "name": "Kansas City Stadium",
      "city": "Kansas City",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-06-25T18:00:00"
    }
  },
  {
    "id": "400021459",
    "matchNumber": 59,
    "stage": "First Stage",
    "group": "D",
    "homeTeamCode": "TUR",
    "homeTeamName": "Türkiye",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "USA",
    "awayTeamName": "USA",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-26T02:00:00Z",
    "venue": {
      "name": "Los Angeles Stadium",
      "city": "Los Angeles",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-06-25T19:00:00"
    }
  },
  {
    "id": "400021461",
    "matchNumber": 60,
    "stage": "First Stage",
    "group": "D",
    "homeTeamCode": "PAR",
    "homeTeamName": "Paraguay",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "AUS",
    "awayTeamName": "Australia",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-26T02:00:00Z",
    "venue": {
      "name": "San Francisco Bay Area Stadium",
      "city": "San Francisco Bay Area",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-06-25T19:00:00"
    }
  },
  {
    "id": "400021489",
    "matchNumber": 61,
    "stage": "First Stage",
    "group": "I",
    "homeTeamCode": "NOR",
    "homeTeamName": "Norway",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "FRA",
    "awayTeamName": "France",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-26T19:00:00Z",
    "venue": {
      "name": "Boston Stadium",
      "city": "Boston",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-26T15:00:00"
    }
  },
  {
    "id": "400021493",
    "matchNumber": 62,
    "stage": "First Stage",
    "group": "I",
    "homeTeamCode": "SEN",
    "homeTeamName": "Senegal",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "IRQ",
    "awayTeamName": "Iraq",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-26T19:00:00Z",
    "venue": {
      "name": "Toronto Stadium",
      "city": "Toronto",
      "country": "Canada",
      "countryCode": "CAN",
      "timeZone": "America/Toronto",
      "localKickoff": "2026-06-26T15:00:00"
    }
  },
  {
    "id": "400021479",
    "matchNumber": 63,
    "stage": "First Stage",
    "group": "G",
    "homeTeamCode": "EGY",
    "homeTeamName": "Egypt",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "IRN",
    "awayTeamName": "IR Iran",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-27T03:00:00Z",
    "venue": {
      "name": "Seattle Stadium",
      "city": "Seattle",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-06-26T20:00:00"
    }
  },
  {
    "id": "400021481",
    "matchNumber": 64,
    "stage": "First Stage",
    "group": "G",
    "homeTeamCode": "NZL",
    "homeTeamName": "New Zealand",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "BEL",
    "awayTeamName": "Belgium",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-27T03:00:00Z",
    "venue": {
      "name": "BC Place Vancouver",
      "city": "Vancouver",
      "country": "Canada",
      "countryCode": "CAN",
      "timeZone": "America/Vancouver",
      "localKickoff": "2026-06-26T20:00:00"
    }
  },
  {
    "id": "400021485",
    "matchNumber": 65,
    "stage": "First Stage",
    "group": "H",
    "homeTeamCode": "CPV",
    "homeTeamName": "Cabo Verde",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "KSA",
    "awayTeamName": "Saudi Arabia",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-27T00:00:00Z",
    "venue": {
      "name": "Houston Stadium",
      "city": "Houston",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-06-26T19:00:00"
    }
  },
  {
    "id": "400021484",
    "matchNumber": 66,
    "stage": "First Stage",
    "group": "H",
    "homeTeamCode": "URU",
    "homeTeamName": "Uruguay",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "ESP",
    "awayTeamName": "Spain",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-27T00:00:00Z",
    "venue": {
      "name": "Guadalajara Stadium",
      "city": "Guadalajara",
      "country": "Mexico",
      "countryCode": "MEX",
      "timeZone": "America/Mexico_City",
      "localKickoff": "2026-06-26T18:00:00"
    }
  },
  {
    "id": "400021508",
    "matchNumber": 67,
    "stage": "First Stage",
    "group": "L",
    "homeTeamCode": "PAN",
    "homeTeamName": "Panama",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "ENG",
    "awayTeamName": "England",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-27T21:00:00Z",
    "venue": {
      "name": "New York/New Jersey Stadium",
      "city": "New York",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-27T17:00:00"
    }
  },
  {
    "id": "400021509",
    "matchNumber": 68,
    "stage": "First Stage",
    "group": "L",
    "homeTeamCode": "CRO",
    "homeTeamName": "Croatia",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "GHA",
    "awayTeamName": "Ghana",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-27T21:00:00Z",
    "venue": {
      "name": "Philadelphia Stadium",
      "city": "Philadelphia",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-27T17:00:00"
    }
  },
  {
    "id": "400021497",
    "matchNumber": 69,
    "stage": "First Stage",
    "group": "J",
    "homeTeamCode": "ALG",
    "homeTeamName": "Algeria",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "AUT",
    "awayTeamName": "Austria",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-28T02:00:00Z",
    "venue": {
      "name": "Kansas City Stadium",
      "city": "Kansas City",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-06-27T21:00:00"
    }
  },
  {
    "id": "400021495",
    "matchNumber": 70,
    "stage": "First Stage",
    "group": "J",
    "homeTeamCode": "JOR",
    "homeTeamName": "Jordan",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "ARG",
    "awayTeamName": "Argentina",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-28T02:00:00Z",
    "venue": {
      "name": "Dallas Stadium",
      "city": "Dallas",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-06-27T21:00:00"
    }
  },
  {
    "id": "400021505",
    "matchNumber": 71,
    "stage": "First Stage",
    "group": "K",
    "homeTeamCode": "COL",
    "homeTeamName": "Colombia",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "POR",
    "awayTeamName": "Portugal",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-27T23:30:00Z",
    "venue": {
      "name": "Miami Stadium",
      "city": "Miami",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-27T19:30:00"
    }
  },
  {
    "id": "400021500",
    "matchNumber": 72,
    "stage": "First Stage",
    "group": "K",
    "homeTeamCode": "COD",
    "homeTeamName": "Congo DR",
    "homeTeamPlaceholder": null,
    "awayTeamCode": "UZB",
    "awayTeamName": "Uzbekistan",
    "awayTeamPlaceholder": null,
    "kickoffUtc": "2026-06-27T23:30:00Z",
    "venue": {
      "name": "Atlanta Stadium",
      "city": "Atlanta",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-27T19:30:00"
    }
  },
  {
    "id": "400021518",
    "matchNumber": 73,
    "stage": "Round of 32",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "2A",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "2B",
    "kickoffUtc": "2026-06-28T19:00:00Z",
    "venue": {
      "name": "Los Angeles Stadium",
      "city": "Los Angeles",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-06-28T12:00:00"
    }
  },
  {
    "id": "400021513",
    "matchNumber": 74,
    "stage": "Round of 32",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "1E",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "3ABCDF",
    "kickoffUtc": "2026-06-29T20:30:00Z",
    "venue": {
      "name": "Boston Stadium",
      "city": "Boston",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-29T16:30:00"
    }
  },
  {
    "id": "400021522",
    "matchNumber": 75,
    "stage": "Round of 32",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "1F",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "2C",
    "kickoffUtc": "2026-06-30T01:00:00Z",
    "venue": {
      "name": "Monterrey Stadium",
      "city": "Monterrey",
      "country": "Mexico",
      "countryCode": "MEX",
      "timeZone": "America/Monterrey",
      "localKickoff": "2026-06-29T19:00:00"
    }
  },
  {
    "id": "400021516",
    "matchNumber": 76,
    "stage": "Round of 32",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "1C",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "2F",
    "kickoffUtc": "2026-06-29T17:00:00Z",
    "venue": {
      "name": "Houston Stadium",
      "city": "Houston",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-06-29T12:00:00"
    }
  },
  {
    "id": "400021523",
    "matchNumber": 77,
    "stage": "Round of 32",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "1I",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "3CDFGH",
    "kickoffUtc": "2026-06-30T21:00:00Z",
    "venue": {
      "name": "New York/New Jersey Stadium",
      "city": "New York",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-06-30T17:00:00"
    }
  },
  {
    "id": "400021514",
    "matchNumber": 78,
    "stage": "Round of 32",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "2E",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "2I",
    "kickoffUtc": "2026-06-30T17:00:00Z",
    "venue": {
      "name": "Dallas Stadium",
      "city": "Dallas",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-06-30T12:00:00"
    }
  },
  {
    "id": "400021520",
    "matchNumber": 79,
    "stage": "Round of 32",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "1A",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "3CEFHI",
    "kickoffUtc": "2026-07-01T01:00:00Z",
    "venue": {
      "name": "Mexico City Stadium",
      "city": "Mexico City",
      "country": "Mexico",
      "countryCode": "MEX",
      "timeZone": "America/Mexico_City",
      "localKickoff": "2026-06-30T19:00:00"
    }
  },
  {
    "id": "400021512",
    "matchNumber": 80,
    "stage": "Round of 32",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "1L",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "3EHIJK",
    "kickoffUtc": "2026-07-01T16:00:00Z",
    "venue": {
      "name": "Atlanta Stadium",
      "city": "Atlanta",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-07-01T12:00:00"
    }
  },
  {
    "id": "400021524",
    "matchNumber": 81,
    "stage": "Round of 32",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "1D",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "3BEFIJ",
    "kickoffUtc": "2026-07-02T00:00:00Z",
    "venue": {
      "name": "San Francisco Bay Area Stadium",
      "city": "San Francisco Bay Area",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-07-01T17:00:00"
    }
  },
  {
    "id": "400021525",
    "matchNumber": 82,
    "stage": "Round of 32",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "1G",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "3AEHIJ",
    "kickoffUtc": "2026-07-01T20:00:00Z",
    "venue": {
      "name": "Seattle Stadium",
      "city": "Seattle",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-07-01T13:00:00"
    }
  },
  {
    "id": "400021526",
    "matchNumber": 83,
    "stage": "Round of 32",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "2K",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "2L",
    "kickoffUtc": "2026-07-02T23:00:00Z",
    "venue": {
      "name": "Toronto Stadium",
      "city": "Toronto",
      "country": "Canada",
      "countryCode": "CAN",
      "timeZone": "America/Toronto",
      "localKickoff": "2026-07-02T19:00:00"
    }
  },
  {
    "id": "400021519",
    "matchNumber": 84,
    "stage": "Round of 32",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "1H",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "2J",
    "kickoffUtc": "2026-07-02T19:00:00Z",
    "venue": {
      "name": "Los Angeles Stadium",
      "city": "Los Angeles",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-07-02T12:00:00"
    }
  },
  {
    "id": "400021527",
    "matchNumber": 85,
    "stage": "Round of 32",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "1B",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "3EFGIJ",
    "kickoffUtc": "2026-07-03T03:00:00Z",
    "venue": {
      "name": "BC Place Vancouver",
      "city": "Vancouver",
      "country": "Canada",
      "countryCode": "CAN",
      "timeZone": "America/Vancouver",
      "localKickoff": "2026-07-02T20:00:00"
    }
  },
  {
    "id": "400021521",
    "matchNumber": 86,
    "stage": "Round of 32",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "1J",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "2H",
    "kickoffUtc": "2026-07-03T22:00:00Z",
    "venue": {
      "name": "Miami Stadium",
      "city": "Miami",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-07-03T18:00:00"
    }
  },
  {
    "id": "400021517",
    "matchNumber": 87,
    "stage": "Round of 32",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "1K",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "3DEIJL",
    "kickoffUtc": "2026-07-04T01:30:00Z",
    "venue": {
      "name": "Kansas City Stadium",
      "city": "Kansas City",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-07-03T20:30:00"
    }
  },
  {
    "id": "400021515",
    "matchNumber": 88,
    "stage": "Round of 32",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "2D",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "2G",
    "kickoffUtc": "2026-07-03T18:00:00Z",
    "venue": {
      "name": "Dallas Stadium",
      "city": "Dallas",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-07-03T13:00:00"
    }
  },
  {
    "id": "400021533",
    "matchNumber": 89,
    "stage": "Round of 16",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "W74",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "W77",
    "kickoffUtc": "2026-07-04T21:00:00Z",
    "venue": {
      "name": "Philadelphia Stadium",
      "city": "Philadelphia",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-07-04T17:00:00"
    }
  },
  {
    "id": "400021530",
    "matchNumber": 90,
    "stage": "Round of 16",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "W73",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "W75",
    "kickoffUtc": "2026-07-04T17:00:00Z",
    "venue": {
      "name": "Houston Stadium",
      "city": "Houston",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-07-04T12:00:00"
    }
  },
  {
    "id": "400021532",
    "matchNumber": 91,
    "stage": "Round of 16",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "W76",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "W78",
    "kickoffUtc": "2026-07-05T20:00:00Z",
    "venue": {
      "name": "New York/New Jersey Stadium",
      "city": "New York",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-07-05T16:00:00"
    }
  },
  {
    "id": "400021531",
    "matchNumber": 92,
    "stage": "Round of 16",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "W79",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "W80",
    "kickoffUtc": "2026-07-06T00:00:00Z",
    "venue": {
      "name": "Mexico City Stadium",
      "city": "Mexico City",
      "country": "Mexico",
      "countryCode": "MEX",
      "timeZone": "America/Mexico_City",
      "localKickoff": "2026-07-05T18:00:00"
    }
  },
  {
    "id": "400021529",
    "matchNumber": 93,
    "stage": "Round of 16",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "W83",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "W84",
    "kickoffUtc": "2026-07-06T19:00:00Z",
    "venue": {
      "name": "Dallas Stadium",
      "city": "Dallas",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-07-06T14:00:00"
    }
  },
  {
    "id": "400021534",
    "matchNumber": 94,
    "stage": "Round of 16",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "W81",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "W82",
    "kickoffUtc": "2026-07-07T00:00:00Z",
    "venue": {
      "name": "Seattle Stadium",
      "city": "Seattle",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-07-06T17:00:00"
    }
  },
  {
    "id": "400021528",
    "matchNumber": 95,
    "stage": "Round of 16",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "W86",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "W88",
    "kickoffUtc": "2026-07-07T16:00:00Z",
    "venue": {
      "name": "Atlanta Stadium",
      "city": "Atlanta",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-07-07T12:00:00"
    }
  },
  {
    "id": "400021535",
    "matchNumber": 96,
    "stage": "Round of 16",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "W85",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "W87",
    "kickoffUtc": "2026-07-07T20:00:00Z",
    "venue": {
      "name": "BC Place Vancouver",
      "city": "Vancouver",
      "country": "Canada",
      "countryCode": "CAN",
      "timeZone": "America/Vancouver",
      "localKickoff": "2026-07-07T13:00:00"
    }
  },
  {
    "id": "400021536",
    "matchNumber": 97,
    "stage": "Quarter-final",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "W89",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "W90",
    "kickoffUtc": "2026-07-09T20:00:00Z",
    "venue": {
      "name": "Boston Stadium",
      "city": "Boston",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-07-09T16:00:00"
    }
  },
  {
    "id": "400021538",
    "matchNumber": 98,
    "stage": "Quarter-final",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "W93",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "W94",
    "kickoffUtc": "2026-07-10T19:00:00Z",
    "venue": {
      "name": "Los Angeles Stadium",
      "city": "Los Angeles",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Los_Angeles",
      "localKickoff": "2026-07-10T12:00:00"
    }
  },
  {
    "id": "400021539",
    "matchNumber": 99,
    "stage": "Quarter-final",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "W91",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "W92",
    "kickoffUtc": "2026-07-11T21:00:00Z",
    "venue": {
      "name": "Miami Stadium",
      "city": "Miami",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-07-11T17:00:00"
    }
  },
  {
    "id": "400021537",
    "matchNumber": 100,
    "stage": "Quarter-final",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "W95",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "W96",
    "kickoffUtc": "2026-07-12T01:00:00Z",
    "venue": {
      "name": "Kansas City Stadium",
      "city": "Kansas City",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-07-11T20:00:00"
    }
  },
  {
    "id": "400021541",
    "matchNumber": 101,
    "stage": "Semi-final",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "W97",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "W98",
    "kickoffUtc": "2026-07-14T19:00:00Z",
    "venue": {
      "name": "Dallas Stadium",
      "city": "Dallas",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/Chicago",
      "localKickoff": "2026-07-14T14:00:00"
    }
  },
  {
    "id": "400021540",
    "matchNumber": 102,
    "stage": "Semi-final",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "W99",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "W100",
    "kickoffUtc": "2026-07-15T19:00:00Z",
    "venue": {
      "name": "Atlanta Stadium",
      "city": "Atlanta",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-07-15T15:00:00"
    }
  },
  {
    "id": "400021542",
    "matchNumber": 103,
    "stage": "Play-off for third place",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "RU101",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "RU102",
    "kickoffUtc": "2026-07-18T21:00:00Z",
    "venue": {
      "name": "Miami Stadium",
      "city": "Miami",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-07-18T17:00:00"
    }
  },
  {
    "id": "400021543",
    "matchNumber": 104,
    "stage": "Final",
    "group": null,
    "homeTeamCode": null,
    "homeTeamName": null,
    "homeTeamPlaceholder": "W101",
    "awayTeamCode": null,
    "awayTeamName": null,
    "awayTeamPlaceholder": "W102",
    "kickoffUtc": "2026-07-19T19:00:00Z",
    "venue": {
      "name": "New York/New Jersey Stadium",
      "city": "New York",
      "country": "United States",
      "countryCode": "USA",
      "timeZone": "America/New_York",
      "localKickoff": "2026-07-19T15:00:00"
    }
  }
] as const satisfies readonly TournamentMatch[];

export const tournamentMetadata = {
  "competition": "FIFA World Cup 2026™",
  "sourceUrl": "https://api.fifa.com/api/v3/calendar/matches?idSeason=285023&language=en&count=200",
  "additionalSourceUrls": [
    "https://digitalhub.fifa.com/m/1be9ce37eb98fcc5/original/FWC26-Match-Schedule_English.pdf",
    "https://api.fifa.com/api/v3/seasons?idCompetition=17&language=en"
  ],
  "importedDate": "2026-05-16",
  "fixtureCount": 104
} as const satisfies TournamentMetadata;
