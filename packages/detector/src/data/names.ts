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
  Annelies Marja Wilma Ria Joke Ans Corrie Truus Mieke Marian Marianne Hennie Jannie Gerdien Willemien Hetty Nel
  Tineke Wilhelmina Cornelia Johanna Geertje Hilda Thea Elly Henny Lia Riet Bep Gonny Ineke Marjan Margreet Mariëlle
  Esther Ellen Jolande Ilona Natasja Miranda Patricia Sharon Kelly Kirsten Lisette Mirjam Nicole Petra Sonja Wendy
  Henk Kees Jan Piet Gerrit Hendrik Cornelis Johannes Willem Theo Bert Ad Ger Joop Hans Harry Jos Rien Rinus Wim
  Jeroen Arjan Erwin Marcel Marco Patrick Raymond Rob Roy Sander Edwin Ferry Jeffrey Marc Remco Bjorn Bjorn Danny
  Hylke Hylkje Sytske Wytske Wietske Sjoukje Tjitske Baukje Jelte Sietse Douwe Tjeerd Wiebe Jildou Ids Ouke Rients
  Jente Femke Fokke Gerlof Hidde Hessel Klaas Lammert Minne Pier Sjoerd Sybren Wobbe Yde Doutzen Froukje Geesje
  Rishi Rajiv Sunil Anil Kiran Kavita Shanti Sita Radha Reshma Nisha Priya Shiva Vikash Ravi Ashwin Sharmila Devika
  Clyde Romeo Rudy Gregory Jermaine Shirley Ginger Patty Glenn Roël Jurgen Edson Dwight Quincy Ryan Shurandy Kenneth
  Semhar Feven Merhawi Yonas Selam Senait Helen Filmon Haben Tesfay Abel Senait Ruta Mulu
  Taras Iryna Oksana Andriy Olena Mykola Bohdan Yulia Dmytro Natalia Olga Svitlana Anastasia Kateryna Vitalii Yaroslav
  Katarzyna Magdalena Joanna Aleksandra Malgorzata Ewa Anna Paweł Krzysztof Andrzej Marek Michał Tomasz Łukasz Kamil
  Wei Mei Ling Jun Hui Yan Xin Li Jie Lan Hao Ming Ying Chen Kai Qing Lian Fang Jing
  Ahmad Khaled Rami Rania Lina Hiba Nour Bashar Majd Omar Yazan Hadi Dima Rasha Ghada Tarek Zaid Samer Leila
  Mustafa Hüseyin Ömer Emre Kemal Murat Can Deniz Ece Elif Buse Merve Kübra Selin Sevgi Tuba Yasemin Gül Ayten
  Mohamed Youssef Khalid Hicham Karim Mounir Nabil Rachid Said Samir Abdelkarim Fouad Latifa Nadia Naima Saida Fatiha
  Dewi Ayu Putri Sari Budi Agus Rudi Indra Wulan Rina Siti Yanti Ratna
  Sem Lucas Levi Finn Daan Luuk Milan Bram Noud Thijs Jesse Sven Ruben Max Tim Tom Niels Lars Koen Stijn Gijs Jens
  Emma Julia Mila Tess Sophie Zoë Sara Nora Yara Eva Liv Lotte Evi Saar Lieke Noor Fenna Lynn Isa Fleur Roos Maud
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

/** Honorifics: what follows is a name, possibly a bare surname ("mevrouw van Dijk"). */
export const HONORIFICS: readonly string[] = [
  "meneer", "mevrouw", "mevr\\.?", "mw\\.?", "mvr\\.?", "dhr\\.?", "de heer", "heer", "mr\\.?", "dr\\.?", "drs\\.?",
  "ir\\.?", "ing\\.?", "prof\\.?", "fam\\.?", "familie", "juffrouw", "juf", "meester", "zuster", "dokter",
  "t\\.?a\\.?v\\.?", "ter attentie van",
  // English forms, for English prompts about Dutch people
  "mrs\\.?", "ms\\.?", "miss", "sir", "madam",
];

/**
 * Relations and roles: what follows is usually a name ("mijn zus Lotte"), but
 * "moeder van Ilyas" means the mother OF Ilyas, so a bare particle phrase is not a surname here.
 */
export const RELATIONS: readonly string[] = [
  "cliënte?", "patiënte?", "collega", "broer", "zus", "zoon", "dochter", "vader", "moeder", "oom", "tante", "opa",
  "oma", "neef", "nicht", "vriend", "vriendin", "buurman", "buurvrouw", "partner", "echtgenote?", "man", "vrouw",
  "leerling", "student", "studente", "docent", "mentor", "coach", "contactpersoon", "behandelaar",
  "huisarts", "verpleegkundige", "medewerker", "medewerkster", "opdrachtgever", "werkgever", "werknemer", "kandidaat",
  "sollicitant", "stagiair", "stagiaire", "begeleider", "casemanager", "consulent",
];

/** Capitalised relation and role words, which must never be pulled into a name. */
export const ROLE_WORDS: ReadonlySet<string> = new Set(
  RELATIONS.flatMap((r) => r.replace(/[?\\.]/g, "").replace(/e$/, "").split(" "))
    .flatMap((w) => [w, w + "e"])
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1)),
);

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

/**
 * Imperative verbs that open many prompts ("Bel Sanne", "Vraag Lotte"). Only used
 * to stop a name from being extended backwards over them; they are NOT general
 * non-names, because some are names too (Wil de Vries, mevrouw Kan).
 */
export const IMPERATIVE_VERBS: ReadonlySet<string> = new Set(
  words(`Bel Mail Stuur App Vraag Zeg Geef Laat Check Bekijk Lees Schrijf Maak Plan Neem Help Herinner Informeer Vat
  Herschrijf Vertaal Controleer Beantwoord Feliciteer Bedank Nodig Meld Regel Zoek Noteer Verstuur Wil Kan Moet Mag
  Zal Stuurt Belt Mailt Vraagt Zegt Geeft`),
);

/** Places whose second word looks like a surname: "Den Bosch", "Den Haag". */
export const DEN_PLACES: ReadonlySet<string> = new Set(words(`Bosch Haag Helder Burg Hoorn Dolder Dungen Ham Bommel Hout Oever Ilp`));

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
  Studio Atelier Woonstichting Woningcorporatie Zorggroep Thuiszorg Uitzendbureau Webshop Kinderopvang School Basisschool
`),
);

/** Word endings that mark an organisation or department rather than a person. */
export const COMPANY_ENDING =
  /^\p{L}{2,}(bedrijf|bedrijven|stichting|administratie|afdeling|centrum|groep|markten|winkels?|kantoor|praktijk|diensten|dienst|service|vereniging|zakelijk|supermarkt|holding|corporatie|opvang|zorg|techniek|advies)$/iu;

/** Words that, when they follow a name, show it is a company name. */
export const COMPANY_SUFFIXES: ReadonlySet<string> = new Set(
  words(`B.V. BV N.V. NV Bouw Advies Groep Holding Zn Zonen Makelaardij Installatietechniek Transport Logistiek
  Accountants Advocaten Notarissen Consultancy Services Media Design Vastgoed Beheer Techniek Totaalbouw Schilders
  Zakelijk Support Engineering Inkoop Verkoop Marketing Finance Facilitair Teamleider Manager Afdeling`),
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
  Maandag Dinsdag Woensdag Donderdag Vrijdag Zaterdag Zondag Amsterdam Rotterdam Utrecht Den Haag Eindhoven Groningen Tilburg Almere Breda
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
  Mr Mrs Ms Miss Sir Madam Dear Dr Drs Prof Ir Ing Dhr Mw Mevr Mvr Fam Hi Hello Thanks Regards Please Write
`),
);
