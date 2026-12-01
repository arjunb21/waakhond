/**
 * Name lists for the person recognizer. Common given names and surnames in the
 * Netherlands, written from general knowledge of Dutch naming (no dataset of
 * real individuals was used). The lists are deliberately not exhaustive: the
 * recognizer also uses context clues, so unknown names can still be found.
 */

const words = (s: string): string[] => s.trim().split(/\s+/);

export const FIRST_NAMES: ReadonlySet<string> = new Set(
  words(`
  Aad Aafke Aaliyah Aart Abdel Abdelkader Abdullah Abel Abdi Adam Adnan Adriaan Agnes Agnieszka Ahmed Aisha Ajay Alex
  Alexander Ali Alicia Amber Amina Amir Amy Ana Anand Andrea Andries Angela Anika Anil Anita Anja Anke Anna Anne
  Anneke Annemarie Annemieke Anouk Anton Arie Arjen Arjun Arno Aron Ashwin Astrid Aya Ayoub Ayşe Bart Bas Bastiaan Bea
  Benjamin Bernard Berend Bert Bilal Bianca Bram Brenda Burak Carla Carlos Carmen Caroline Casper Charlotte Chantal
  Chris Christiaan Cindy Claudia Coen Cor Corné Daan Daniel Daniëlle Danny David Debora Demi Dennis Désirée Devi Dewi
  Dick Diederik Dirk Djamila Dominique Dora Dries Duco Dylan Edwin Eef Elif Elise Elisabeth Ella Ellen Els Elske
  Emine Emma Emre Erik Ernst Esmee Esra Esther Eva Evelien Ewout Fabian Fadoua Fatima Fatma Femke Floor Floris Frank
  Freek Frederik Frits Gaby Gerard Gerben Gerda Gerrit Gert Gijs Gerrie Grietje Guus Hamid Hamza Hanna Hannah Hans
  Hassan Hatice Hein Hendrik Henk Herman Hidde Hilde Hugo Huib Hüseyin Ibrahim Ilias Ilse Imane Inge Ingrid Irene
  Isa Isabel Isabella Ivo Jaap Jacob Jamal Jan Janneke Jasper Jayden Jelle Jeroen Jesse Jet Jeroen Jill Joep Johan
  Johanna Johannes Jolanda Jonas Joost Joris Josephine Joyce Julia Julian Juliette Jurgen Justin Kaj Karel Karin Kas
  Katarzyna Kees Kevin Khadija Kim Klaas Koen Kofi Kwame Lars Laura Laurens Lea Leon Liam Lieke Lies Linda Lisa Lisanne
  Lise Lotte Louise Luc Luca Lucas Lucía Luuk Maaike Maarten Mahmut Maria Mariam Marianne Marieke Marijke Marit Mariska
  Marjolein Mark Marleen Marloes Martijn Martin Mats Matthijs Maud Max Meryem Mehmet Melanie Merel Michel Michiel
  Mila Milan Mirjam Mohamed Mohammed Monique Mustafa Myrthe Nadia Naima Nathalie Nick Niels Nienke Nina Nora Nordin
  Olga Olivia Omar Otto Özlem Patrick Paul Pauline Peter Petra Piet Pieter Pim Piotr Priya Quinten Rachid Rajesh Ravi
  Rebecca Remco Renate Rik Rianne Richard Rick Rob Robert Robin Roel Roelof Romano Ronald Rosa Ruben Rutger Ruud Saar
  Sabine Sam Samira Sanne Sara Sarah Sander Sandra Saskia Sem Senna Serkan Shanti Simone Sjaak Sjoerd Soufiane Sophie
  Stefan Stijn Suzanne Sven Tamara Tanja Teun Thijs Thomas Tim Tineke Tobias Tom Tomasz Ton Twan Ugur Vera Victor
  Vincent Wendy Wessel Willem Wim Wouter Yara Yasmina Yasmine Yusuf Yvonne Zainab Zeynep Zoë
  Noa Noah Fenna Tess Jasmijn Finn Levi Jayden Evi Liv Lynn Elin Nova Fien Zara Luna Mia Nour Noud Siem Jens Ties
  Olivier Boaz Mason Sofie Sophia Lina Lieke Merel Marit Femke Lotte Esmée Jade Elin Hailey Amira Mohammed Ahmet
  Ayla Yasmin Rayan Adam Ilyas Younes Sami Riley Owen Dex Vince Hannes Joep Stan Niek Rens Wout Jurre Sepp Bente
`),
);

/**
 * Given names that are also ordinary Dutch words ("roos" is a rose, "wil" is
 * "want", "ben" is "am"). Only flagged when capitalised mid-sentence or when a
 * clue such as a greeting points at a person.
 */
export const AMBIGUOUS_FIRST_NAMES: ReadonlySet<string> = new Set(
  words(`Roos Fleur Iris Jade Lente Storm Mees Hoop Noor Sterre Ben Wil Will Frans Job Bob May Lief Mus Vos Puck Ster Pien Bo`),
);

/** Full surnames as written, with tussenvoegsel where it belongs to the name. */
export const SURNAMES: ReadonlySet<string> = new Set([
  ...words(`
  Jansen Janssen Bakker Visser Smit Meijer Meyer Mulder Bos Vos Peters Hendriks Dekker Brouwer Dijkstra Smits Kok
  Jacobs Vermeulen Schouten Willems Hoekstra Maas Verhoeven Koster Prins Blom Huisman Peeters Kuipers Post Kuiper
  Veenstra Kramer Scholten Martens Vink Willemsen Timmermans Groen Molenaar Hermans Bosch Gerritsen Evers Brink
  Wouters Koning Boersma Hofman Sanders Jonker Bosman Hoogendoorn Kroon Mertens Wolters Kok Verbeek Driessen Postma
  Claassen Huijsmans Wijnands Lambregts Hoogland Vermeer Verschuren Bouwman Koopman Schipper Timmerman Kuijpers
  Verbruggen Pronk Klaassen Brands Rutten Wijnen Goossens Hoek Bakkers Wolf Haan Groot Lammers Snijders Verhagen
  Kaya Yılmaz Yildiz Yıldız Demir Şahin Sahin Çelik Celik Öztürk Ozturk Aydın Aydin Arslan Doğan Dogan Kılıç Kilic
  Koç Erdoğan Polat Aksoy Bulut Güneş Kurt Özdemir Benali Bouzid Amrani Ouali Haddou Boukhari Ahmadi Mohammadi
  Chaouch Azzouzi Bouali Ziani Ouazzani Tahiri Nguyen Tran Kartosen Ramdin Jagessar Ramsaran Biharie Mahabier
  Soekhoe Ramautar Bhagwandin Kalloe Santoso Kusuma Setiawan Kowalski Nowak Wiśniewski Kowalczyk García Rodríguez
  Fernández Martínez Mensah Owusu Boateng Asante Pereira Silva Rossi Müller Schmidt Wagner Novak Horvat Popescu
  Wolterink Hesselink Nijhuis Oosterhuis Kampen Tuinstra Zijlstra Wierda Terpstra Bergsma Hiemstra Visscher
  Lindeboom Steenbergen Dijkhuizen Westerhof Hoogeveen Heijnen Spronk Rietveld Veldhuis Zwart Mol Valk Haas
`),
  "de Jong", "de Vries", "van den Berg", "van Dijk", "de Boer", "de Groot", "van Leeuwen", "de Wit", "de Graaf",
  "van der Meer", "van der Linden", "de Haan", "van den Heuvel", "van der Veen", "van den Broek", "de Bruijn",
  "de Bruin", "van der Heijden", "van Beek", "van Vliet", "van de Ven", "van Dam", "van der Wal", "de Lange",
  "van Wijk", "van den Brink", "de Ruiter", "van der Laan", "de Leeuw", "van Rijn", "van Dongen", "van der Ploeg",
  "de Klerk", "van Doorn", "van Os", "de Kok", "van der Zee", "van Loon", "de Waal", "van Zanten", "ten Brink",
  "ter Horst", "van Essen", "van Hout", "de Vos", "de Jager", "van der Sluis", "de Wilde", "van der Velde",
  "El Amrani", "El Idrissi", "El Khatib", "El Ouali", "Ait Taleb", "Ben Ali",
]);

/**
 * Surnames that are also ordinary words: occupations (bakker, visser, smit,
 * molenaar), adjectives (groot, zwart) and things (bos, hoek, post, kroon).
 * These are only flagged with a clue: a title, a first name, initials, a
 * capital letter mid-sentence, or an earlier unambiguous mention.
 */
export const AMBIGUOUS_SURNAMES: ReadonlySet<string> = new Set(
  words(`
  Bakker Visser Smit Mulder Bos Vos Dekker Brouwer Kok Koster Prins Blom Huisman Post Kuiper Kramer Vink Groen
  Molenaar Bosch Brink Koning Kroon Hoek Wolf Haan Groot Schipper Timmerman Koopman Bouwman Zwart Mol Valk Haas
  Boer Jong Wit Bruin Lange Graaf Leeuw Ruiter Jager Waal Klerk Wilde Kurt Polat Bulut Güneş Pronk Hof Hoogland
  Kampen Haas Brands Snijders Jonker Rossi Silva Novak
`),
);

/** Tussenvoegsels and name particles, lowercase. Capitalised forms are derived. */
export const PARTICLES: readonly string[] = [
  "van", "von", "de", "der", "den", "het", "'t", "ter", "ten", "te", "in", "op", "la", "le", "du", "da", "di", "del",
  "dos", "el", "al", "ben", "bin", "abu", "ait", "uit",
];

/** Words that introduce a person: titles, relations and roles. */
export const TITLE_WORDS: readonly string[] = [
  "meneer", "mevrouw", "mevr\\.?", "mw\\.?", "mvr\\.?", "dhr\\.?", "de heer", "heer", "mr\\.?", "dr\\.?", "drs\\.?",
  "ir\\.?", "ing\\.?", "prof\\.?", "fam\\.?", "familie", "juffrouw", "juf", "meester", "zuster", "dokter",
  "t\\.?a\\.?v\\.?", "ter attentie van", "cliënte?", "patiënte?", "collega", "broer", "zus", "zoon", "dochter",
  "vader", "moeder", "oom", "tante", "opa", "oma", "neef", "nicht", "vriend", "vriendin", "buurman", "buurvrouw",
  "partner", "echtgenote?", "man", "vrouw", "leerling", "student", "studente", "docent", "manager", "mentor",
  "coach", "contactpersoon", "behandelaar", "huisarts", "verpleegkundige", "medewerker", "medewerkster",
];

/** Greeting words: a capitalised word right after one of these is very likely a name. */
export const GREETING_WORDS: readonly string[] = [
  "beste", "lieve", "liefste", "hoi", "hoihoi", "hey", "hee", "hai", "hallo", "hello", "hi", "dag", "goedemorgen",
  "goedemiddag", "goedenavond", "dear", "geachte", "yo", "doei", "dankjewel", "bedankt", "thanks", "sorry",
];

/** Form field labels whose value is a person's name: "Naam: ...", "Aanvrager: ...". */
export const NAME_FIELD_LABELS: readonly string[] = [
  "naam", "volledige naam", "voornaam", "achternaam", "aan", "van", "aanvrager", "cliënt", "client", "patiënt", "patient",
  "contactpersoon", "werknemer", "medewerker", "huurder", "verhuurder", "koper", "verkoper", "partner",
  "gegevens partner", "behandelaar", "ondertekend", "ouder", "verzorger", "leerling", "rekeninghouder",
  "naam rekeninghouder", "t\\.n\\.v\\.", "tnv", "cc", "bezorgd bij", "gemachtigde", "melder", "klant",
];

/** Words that follow a greeting or an @ but address a group, not a person. */
export const GROUP_WORDS: ReadonlySet<string> = new Set(
  words(`allemaal iedereen team jij jullie daar allen mensen collega collegas collega's dames heren schat lieverd
  man gast buur maat lieve hier here all channel everyone admin support info hoi hey hallo dag klant klanten lezer
  lezers meneer mevrouw heer vriend vrienden vriendin buurman buurvrouw familie ouders kinderen jongens meiden`),
);

/** Closings: the next line usually holds the sender's name. */
export const CLOSING_WORDS: readonly string[] = [
  "groet", "groeten", "groetjes", "gr\\.?", "mvg", "m\\.v\\.g\\.?", "liefs", "cheers", "kind regards", "regards",
  "hartelijke groet", "vriendelijke groet", "met vriendelijke groet", "met vriendelijke groeten", "doei", "xx", "x",
];

/** Words that mark a business: the name next to them is a company, not a person. */
export const COMPANY_WORDS: ReadonlySet<string> = new Set(
  words(`
  Bakkerij Slagerij Autobedrijf Garage Kapsalon Bouwbedrijf Installatiebedrijf Schildersbedrijf Loodgietersbedrijf
  Firma Fa. Restaurant Café Hotel Stichting Vereniging Bedrijf Advocatenkantoor Notariskantoor Tandartspraktijk
  Huisartsenpraktijk Apotheek Makelaardij Transportbedrijf Hoveniersbedrijf Timmerbedrijf Drukkerij Brouwerij Boekhandel
  Bloemisterij Groothandel Supermarkt Winkel Kantoor Administratiekantoor Accountantskantoor Fysiotherapie Praktijk
`),
);

/** Words that, when they follow a name, show it is a company name. */
export const COMPANY_SUFFIXES: ReadonlySet<string> = new Set(
  words(`B.V. BV N.V. NV Bouw Advies Groep Holding Zn Zonen Makelaardij Installatietechniek Transport Logistiek
  Accountants Advocaten Notarissen Consultancy Services Media Design Vastgoed Beheer Techniek Totaalbouw Schilders`),
);

/**
 * Capitalised words that are never (or almost never) names: sentence openers,
 * weekdays, months, places and common nouns that appear in greetings.
 */
export const NOT_NAMES: ReadonlySet<string> = new Set(
  words(`
  Ik Je Jij U Wij We Ze Zij Hij Het De Een Dit Dat Deze Die Er Daar Hier Wat Wie Waar Hoe Wanneer Waarom En Of Maar
  Want Dus Ook Nog Al Wel Niet Geen Graag Bedankt Dank Thanks Groet Groeten Groetjes Hoi Hallo Beste Met Voor Na Bij
  Op In Aan Om Tot Sinds Vanaf Over Morgen Vandaag Gisteren Vanavond Vanochtend Vanmiddag Straks Zometeen Allemaal
  Iedereen Team Collega Collega's Collegas Klant Klanten Lezer Dames Heren Allen Jullie Mensen Meneer Mevrouw Heer
  Sorry Ja Nee Oké Ok Top Super Fijn Prima Let Zie NB PS Re Fwd Onderwerp Bijlage Factuur Afdeling Gemeente
  Belastingdienst Nederland Nederlandse Engels Duits Zorgverzekeraar Huisarts Ziekenhuis Klantenservice Support
  Maandag Dinsdag Woensdag Donderdag Vrijdag Zaterdag Zondag Januari Februari Maart April Mei Juni Juli Augustus
  September Oktober November December Amsterdam Rotterdam Utrecht Den Haag Eindhoven Groningen Tilburg Almere Breda
  Nijmegen Arnhem Haarlem Enschede Apeldoorn Amersfoort Zaanstad Zwolle Leiden Maastricht Dordrecht Delft Gouda
  Alkmaar Leeuwarden Deventer Hilversum Venlo Assen Emmen Helmond Oss Ede Schiedam Zoetermeer Purmerend Hoorn Lelystad
  Roermond Middelburg Vlissingen Gent Antwerpen Brussel Bedrijf Dossier Kenmerk Polis Contract Order Bestelling
  Totaal Subtotaal Btw BTW Iban IBAN Bsn BSN Tel Telefoon Mobiel Email Mail E-mail Adres Postcode Woonplaats
  Naam Voornaam Achternaam Geboortedatum Geboren Datum Betreft Inzake Ref Opmerking Opmerkingen Notitie Notities
  Verslag Gesprek Intake Afspraak Vergadering Agenda Bericht Groetjes Liefs Cheers Mvg Hartelijk Vriendelijke
  Hey Hee Hi Hello Dag Doei Goedemorgen Goedemiddag Goedenavond Welkom Gefeliciteerd Proost Succes Veel Alvast
  Ziekte Klacht Klachten Medicatie Diagnose Behandeling Verzekering Werkgever Werknemer Huurder Verhuurder Koper
  Verkoper Aanvrager Cliënt Client Patiënt Patient Leerling Ouder Ouders Kind Kinderen Familie Gezin Broer Zus
  Volgens Namens Zonder Samen Daarna Toen Echter Helaas Gelukkig Natuurlijk Misschien Eerst Verder Volgende Vorige
  Lieve Liefste Geachte Vanmorgen Vannacht Overmorgen Eergisteren Inmiddels Binnenkort Zojuist Net Even Zeker Mevr
  Volgens Voorbeeld Deadline Planning Project Status Update Vraag Antwoord Taak Actie Besluit Conclusie Advies
  Eerste Tweede Laatste Graag Hartelijke Hartelijk
`),
);
