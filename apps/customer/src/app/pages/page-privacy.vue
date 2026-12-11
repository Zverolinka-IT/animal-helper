<script setup lang="ts">
import { RouterLink } from 'vue-router'
import logo from '@/assets/brand/logo-orange.svg'
import facebook from '@/assets/privacy/facebook.svg'
import instagram from '@/assets/privacy/instagram.svg'
import linkedin from '@/assets/privacy/linkedin.svg'
import footerDivider from '@/assets/privacy/footer-divider.svg'
import { shellFixture } from './fixtures/shell'
import { privacyTitle } from '../privacy'

const socialIcons = { facebook, instagram, linkedin }
const socials = shellFixture.socials.map(social => ({
  ...social,
  image: socialIcons[social.icon as keyof typeof socialIcons]
}))
</script>

<template>
  <div class="flex flex-1 flex-col">
    <article class="privacy-policy" lang="sk">
      <h1>{{ privacyTitle }}</h1>
      <p>
        Tieto zásady vysvetľujú, ako spracúvame osobné údaje na webovej stránke a v aplikácii Zverolinka: pri hlásení
        zvieraťa v núdzi, koordinácii pomoci, odbere noviniek, záujme o dobrovoľníctvo, darovaní a používaní cookies. Sú
        určené aj ľuďom uvedeným v hlásení alebo zachyteným na fotografii či videu.
      </p>
      <section>
        <h2 id="privacy-section-1">1. Kto je prevádzkovateľom</h2>
        <p>
          Prevádzkovateľom je občianske združenie <strong>Zvierací ombudsman</strong> (pôvodne Aliancia združení na
          ochranu zvierat), IČO: 42 268 737, so sídlom Námestie SNP 463/3, 811 06 Bratislava-Staré Mesto (ďalej len
          „združenie“ alebo „my“). Združenie prevádzkuje projekt Zverolinka.
        </p>
        <p>
          Vo veciach ochrany osobných údajov nás môžete kontaktovať na
          <a href="mailto:info@zverolinka.sk">info@zverolinka.sk</a> alebo písomne na adrese sídla.
        </p>
      </section>
      <section>
        <h2 id="privacy-section-2">2. Aké údaje získavame</h2>
        <p>
          Pri hlásení spracúvame telefónne číslo a e-mail, dobrovoľne uvedené meno a priezvisko, polohu zvieraťa zadanú
          alebo potvrdenú vo formulári, čas, odpovede na otázky, opis situácie, fotografie a videá. Súčasťou prípadu sú
          aj doplnenia, komunikácia, informácie o poskytnutej pomoci, jej výsledku alebo dôvodoch, pre ktoré sa
          nepodarila. Pri vypĺňaní hlásenia zaznamenávame zobrazené kroky a možnosti pomoci, vybrané odpovede a
          stlačenia tlačidiel či odkazov na odporúčané kontakty. Zaznamenáva sa otvorenie odkazu na telefónne číslo.
          Obsah telefonátov sa nezaznamenáva.
        </p>
        <p>
          Hlásenie môže obsahovať údaje o svedkoch, držiteľovi zvieraťa, osobe označenej v hlásení alebo iných ľuďoch:
          meno, kontakt, adresu, podobizeň, hlas, evidenčné číslo vozidla či opis ich konania. Súbory môžu obsahovať aj
          technické metadáta, napríklad čas vyhotovenia a súradnice. Posielajte len údaje a zábery potrebné na
          objasnenie situácie.
        </p>
        <p>
          Údaje získavame od vás, od iných oznamovateľov a svedkov, od našich dobrovoľníkov, zapojených organizácií a
          príslušných orgánov. Ak je to potrebné na preverenie prípadu, môžeme ich doplniť z relevantných verejne
          dostupných zdrojov, napríklad verejných registrov alebo verejných príspevkov na sociálnych sieťach. Tvrdenie
          oznamovateľa evidujeme ako tvrdenie, nie ako preukázanú vinu.
        </p>
        <p>
          Pri návšteve webu a aplikácie vznikajú technické údaje, najmä IP adresa, čas požiadavky, údaje o zariadení a
          prehliadači a záznamy o fungovaní služby. Pri povolených analytických alebo marketingových technológiách sa
          spracúvajú aj údaje o návšteve a interakciách. Pri darovaní získavame údaje od darcovských platforiem a banky.
        </p>
      </section>
      <section>
        <h2 id="privacy-section-3">3. Na čo údaje používame</h2>
        <p>
          Každý účel má vlastný právny základ. Poskytnutie kontaktu na riešenie prípadu vás automaticky neprihlasuje na
          newsletter ani neznamená súhlas so zverejnením vašej totožnosti.
        </p>
        <div class="privacy-table-scroll" tabindex="0" role="region" aria-labelledby="privacy-section-3">
          <table class="privacy-table">
            <thead>
              <tr>
                <th scope="col">Účel</th>
                <th scope="col">Aké údaje a na čo</th>
                <th scope="col">Právny základ</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Riešenie hlásenia a koordinácia pomoci</th>
                <td>
                  Kontakt, obsah hlásenia, miesto, prílohy, komunikácia a priebeh vypĺňania formulára. Záznam krokov
                  pomáha poverenému tímu zistiť, aké možnosti pomoci sa vám zobrazili a ktoré ste vyskúšali.
                </td>
                <td>
                  Oprávnený záujem podľa čl. 6 ods. 1 písm. f) GDPR na účinnej pomoci zvieratám, preverení hlásení a
                  koordinácii pomoci. Osobitný režim podozrení na trestnú činnosť je uvedený nižšie.
                </td>
              </tr>
              <tr>
                <th scope="row">Oznámenia a zákonná súčinnosť</th>
                <td>
                  Nevyhnutné podklady pre políciu, prokuratúru, súd alebo iný oprávnený orgán, ak poskytnutie vyžaduje
                  zákon.
                </td>
                <td>Zákonná povinnosť podľa čl. 6 ods. 1 písm. c) GDPR, najmä § 3 ods. 1 a 2 Trestného poriadku.</td>
              </tr>
              <tr>
                <th scope="row">Dobrovoľné odovzdanie vášho kontaktu</th>
                <td>
                  Meno a priezvisko, ak ich uvediete, telefón a e-mail pre orgán alebo organizáciu, ktorá sa zapája do
                  pomoci.
                </td>
                <td>Samostatný súhlas podľa čl. 6 ods. 1 písm. a) GDPR. Jeho neudelenie nebráni odoslaniu hlásenia.</td>
              </tr>
              <tr>
                <th scope="row">Newsletter a informácie o podpore</th>
                <td>
                  E-mail, prípadne meno a zvolené záujmy. Novinky Zverolinky a Zvieracieho ombudsmana, rady a
                  príležitostné výzvy na darovanie.
                </td>
                <td>Samostatný súhlas podľa čl. 6 ods. 1 písm. a) GDPR.</td>
              </tr>
              <tr>
                <th scope="row">Záujem o dobrovoľníctvo</th>
                <td>Meno, e-mail, prípadne telefón a uvedený záujem. Kontaktovanie záujemcu a organizácia náboru.</td>
                <td>
                  Samostatný súhlas podľa čl. 6 ods. 1 písm. a) GDPR. Pri vzniku spolupráce poskytneme informácie aj o
                  ďalšom spracúvaní.
                </td>
              </tr>
              <tr>
                <th scope="row">Telefonické oslovenie so žiadosťou o podporu</th>
                <td>
                  Meno, telefón, stručný výsledok hovoru a dohodnutý ďalší kontakt. Len ak sa na takéto oslovenie
                  osobitne prihlásite.
                </td>
                <td>
                  Samostatný súhlas podľa čl. 6 ods. 1 písm. a) GDPR; kontakt z hlásenia na tento účel automaticky
                  nepoužijeme.
                </td>
              </tr>
              <tr>
                <th scope="row">Dary a prípadné odmeny z kampane</th>
                <td>Identifikačné a kontaktné údaje, údaje o dare a platbe, prípadne adresa na doručenie odmeny.</td>
                <td>
                  Plnenie príslušnej zmluvy podľa čl. 6 ods. 1 písm. b), účtovné povinnosti podľa písm. c) a ochrana
                  konkrétnych nárokov podľa písm. f) GDPR.
                </td>
              </tr>
              <tr>
                <th scope="row">Prevádzka, bezpečnosť a bežná komunikácia</th>
                <td>
                  Technické záznamy, rozpracovaný formulár a správy, ktoré nám pošlete. Ochrana pred spamom, riešenie
                  porúch a odpovede na otázky.
                </td>
                <td>
                  Oprávnený záujem podľa čl. 6 ods. 1 písm. f) GDPR na bezpečnej a funkčnej službe a vybavení
                  komunikácie.
                </td>
              </tr>
              <tr>
                <th scope="row">Analytika a meranie kampaní</th>
                <td>
                  Údaje o návšteve, zdroji návštevy, zariadení a zvolených interakciách; identifikátory cookies a
                  obdobných technológií.
                </td>
                <td>
                  Súhlas podľa čl. 6 ods. 1 písm. a) GDPR a pravidiel pre cookies. Analytické a marketingové účely si
                  vyberáte samostatne.
                </td>
              </tr>
              <tr>
                <th scope="row">Evidencia súhlasov a ochrana práv</th>
                <td>
                  Znenie, čas a rozsah súhlasu alebo jeho odvolania, minimálny záznam o odmietnutí; údaje potrebné na
                  vybavenie vašich práv a konkrétnych nárokov.
                </td>
                <td>
                  Zákonná povinnosť podľa čl. 6 ods. 1 písm. c) GDPR; ochrana a preukazovanie práv a rešpektovanie
                  odmietnutia aj podľa písm. f).
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h2 id="privacy-section-4">4. Kontakt pri hlásení a komu ho poskytneme</h2>
        <p>
          Na odoslanie hlásenia je potrebné uviesť telefón a e-mail. Telefón používame na operatívne doplnenie
          informácií; e-mail na písomnú komunikáciu, doplnenia a informovanie o riešení. Pri týraní a zanedbávaní vás o
          vybavení podnetu upovedomíme e-mailom. Môžeme sa vám ozvať aj na overenie výsledku pomoci. Meno a priezvisko
          sú nepovinné. Bez telefónu a e-mailu nemožno hlásenie odoslať; nejde o všeobecnú zákonnú povinnosť poskytnúť
          údaje práve nášmu združeniu.
        </p>
        <p>
          V rámci Zverolinky s potrebnými údajmi pracuje poverený tím a naši terénni dobrovoľníci, ktorých oslovíme pri
          hľadaní alebo poskytovaní pomoci. Na koordináciu využívame platformu Solved. Oslovení dobrovoľníci môžu dostať
          obsah hlásenia, polohu, prílohy a kontaktné údaje potrebné na spojenie s vami. S údajmi pracujú podľa našich
          pokynov a iba na riešenie prípadu.
        </p>
        <p>
          Na základe samostatného súhlasu môžeme váš kontakt odovzdať aj obci alebo mestu, veterinárovi, útulku,
          záchrannej stanici, organizácii ochrany prírody, regionálnej veterinárnej a potravinovej správe, polícii,
          prokuratúre alebo inej organizácii zapojenej do konkrétnej pomoci.
        </p>
        <p>
          Ak tento súhlas neudelíte, pri bežnom postúpení odovzdáme iba potrebné informácie o prípade bez vašich
          kontaktných a ďalších identifikujúcich údajov. Pred poskytnutím kontrolujeme aj prílohy. Výnimkou je
          poskytnutie, ktoré od nás vyžaduje zákon. Úplnú anonymitu nemožno zaručiť: totožnosť môže vyplynúť aj z
          miesta, okolností alebo obsahu dôkazu.
        </p>
        <p>
          K údajom môžu mať v nevyhnutnom rozsahu prístup aj poskytovatelia technických, právnych a účtovných služieb.
          Ak zavoláte sami na kontakt zobrazený v aplikácii, údaje poskytujete priamo tomu, komu voláte; jeho
          spracúvanie sa riadi jeho vlastnými pravidlami.
        </p>
      </section>
      <section>
        <h2 id="privacy-section-5">5. Hlásenia týrania a údaje o ďalších osobách</h2>
        <p>
          Hlásenia najprv posúdi tím Zvieracieho ombudsmana. Overujeme ich obsah a podľa potreby požiadame o doplnenie.
          Ak zistíme skutočnosti nasvedčujúce spáchaniu trestného činu, bez meškania ich oznámime polícii alebo
          prokuratúre. Predbežné posúdenie nenahrádza vyšetrovanie a nesmie odkladať splnenie zákonnej oznamovacej
          povinnosti.
        </p>
        <p>
          Údaje spojené s podozrením na trestnú činnosť podliehajú osobitným pravidlám podľa čl. 10 GDPR. Na účely
          zákonného oznámenia a súčinnosti spracúvame iba nevyhnutné podklady. Samotný oprávnený záujem nie je
          všeobecným oprávnením vytvárať databázu údajných páchateľov. Identifikujúce podklady neposkytujeme verejnosti
          ani ich nerozosielame celej dobrovoľníckej databáze.
        </p>
        <p>
          Ak sa hlásenie týka vás, môžete požiadať o informácie o spracúvaní a zdroji údajov, o opravu nepresností alebo
          doplnenie vlastného vyjadrenia. Pri sprístupnení podkladov chránime aj práva iných osôb. Informácie podľa čl.
          14 GDPR poskytujeme v zákonných lehotách, spravidla najneskôr do jedného mesiaca, prípadne skôr pri prvom
          kontakte alebo poskytnutí údajov ďalšiemu príjemcovi. Zákonnú výnimku posudzujeme podľa okolností konkrétneho
          prípadu; samotné zverejnenie týchto zásad individuálne informovanie automaticky nenahrádza.
        </p>
      </section>
      <section>
        <h2 id="privacy-section-6">6. Fotografie, videá a zverejnenie príbehu</h2>
        <p>
          Prílohy používame predovšetkým na posúdenie situácie a pomoc zvieraťu. Môžete pokračovať aj bez fotografie
          alebo videa. Ak je to možné, zachyťte zviera a potrebné okolnosti bez zbytočných záberov ľudí, dokladov a
          súkromia. Pri dôkazoch neodstraňujte skutočnosti dôležité pre objasnenie prípadu; ich bezpečné ďalšie použitie
          posúdime individuálne.
        </p>
        <p>
          Príbeh zvieraťa alebo jeho zábery môžeme použiť na webe, sociálnych sieťach a vo fundraisingových materiáloch
          až po posúdení práv k záznamu a ochrany súkromia. Na takúto komunikáciu pripravujeme verziu, z ktorej nemožno
          primeranými prostriedkami identifikovať oznamovateľa ani iné osoby, a to ani podľa hlasu, adresy, metadát či
          súvislostí.
        </p>
        <p>
          Ak má zverejnenie obsahovať identifikovateľnú osobu alebo jej osobné údaje, vopred si vyžiadame jej samostatný
          súhlas s konkrétnym použitím, ak sa neuplatní iný osobitne posúdený zákonný dôvod. Súhlas oznamovateľa
          nenahrádza súhlas ďalších zachytených osôb. Odoslanie hlásenia samo osebe nie je súhlasom so zverejnením
          totožnosti ani licenciou na ľubovoľné využitie cudzej fotografie.
        </p>
        <p>
          Pre verejné štatistiky a vyhodnocovanie fungovania pomoci používame anonymizované alebo súhrnné údaje.
          Odstránenie samotného mena nestačí, ak je možné osobu naďalej rozpoznať.
        </p>
      </section>
      <section>
        <h2 id="privacy-section-7">7. Služby, ktoré využívame</h2>
        <p>
          Na zabezpečenie služby používame tieto nástroje. Sprostredkovatelia spracúvajú údaje podľa našich pokynov;
          samostatní prevádzkovatelia zodpovedajú za vlastné účely spracúvania.
        </p>
        <div class="privacy-table-scroll" tabindex="0" role="region" aria-labelledby="privacy-section-7">
          <table class="privacy-table privacy-table--providers">
            <thead>
              <tr>
                <th scope="col">Služba / poskytovateľ</th>
                <th scope="col">Na čo službu využívame</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Vercel, Inc.</th>
                <td>
                  Hosting a technická dostupnosť webu a aplikácie vrátane služby Vercel AI Gateway pri rozpoznávaní
                  zvieraťa.
                </td>
              </tr>
              <tr>
                <th scope="row">OpenAI</th>
                <td>Spracovanie fotografie na návrh druhu zvieraťa cez Vercel AI Gateway podľa časti 12.</td>
              </tr>
              <tr>
                <th scope="row">Neon, Inc.</th>
                <td>Databáza webu a aplikácie; používané dátové centrum vo Frankfurte v EÚ.</td>
              </tr>
              <tr>
                <th scope="row">Cloudflare, Inc. - Turnstile</th>
                <td>Databáza webu a aplikácie; používané dátové centrum vo Frankfurte v EÚ.</td>
              </tr>
              <tr>
                <th scope="row">ECOMAIL.CZ, s.r.o. - Ecomail</th>
                <td>Evidencia prihlásených kontaktov a odosielanie newsletterov.</td>
              </tr>
              <tr>
                <th scope="row">Platforma Solved</th>
                <td>Databáza dobrovoľníkov a koordinácia pomoci.</td>
              </tr>
              <tr>
                <th scope="row">Google Maps</th>
                <td>
                  Mapa a vyhľadávanie miesta. Google môže pri načítaní mapy získať IP adresu, technické údaje a
                  vyhľadávanú alebo zvolenú lokalitu. Pre používateľov v EHP je príslušnou spoločnosťou spravidla Google
                  Ireland Limited.
                </td>
              </tr>
              <tr>
                <th scope="row">Google Analytics</th>
                <td>
                  Štatistiky návštevnosti a používania po súhlase s analytikou; pri službách pre EHP spravidla Google
                  Ireland Limited.
                </td>
              </tr>
              <tr>
                <th scope="row">CookieYes Limited</th>
                <td>Zobrazenie nastavení cookies a evidencia vašej voľby.</td>
              </tr>
              <tr>
                <th scope="row">DARUJME.sk a StartLab</th>
                <td>
                  Spracovanie darov a informácií o podpore kampaní; prístup máme k údajom sprístupneným príslušnou
                  platformou. DARUJME.sk prevádzkuje Centrum pre filantropiu, n. o. Platobné služby a vlastné účely
                  platforiem sa riadia aj ich zásadami.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Pri využití týchto služieb môže dochádzať k prenosom alebo vzdialenému prístupu mimo Európskeho hospodárskeho
          priestoru, najmä do USA; pri CookieYes aj v súvislosti s poskytovateľom zo Spojeného kráľovstva. Uloženie
          databázy v EÚ samo osebe nevylučuje prístup zo zahraničia.
        </p>
        <p>
          Prenosy zabezpečujeme na základe príslušného rozhodnutia Európskej komisie o primeranosti, ak sa na daný
          prenos vzťahuje, alebo štandardných zmluvných doložiek a potrebných doplnkových opatrení. Na EU-U.S. Data
          Privacy Framework sa možno spoliehať len pri príjemcovi s platnou certifikáciou pre daný prenos. Informácie o
          konkrétnom prenose a kópiu relevantných záruk si môžete vyžiadať na
          <a href="mailto:info@zverolinka.sk">info@zverolinka.sk</a><strong>.</strong>
        </p>
        <p>
          Ďalší poskytovatelia úložiska príloh, technickej správy, e-mailovej komunikácie, právnych a účtovných služieb
          môžu spracúvať iba údaje potrebné na danú službu. Kontaktné údaje z hlásení nepredávame ani ich neodovzdávame
          na vlastné marketingové oslovovanie iných subjektov.
        </p>
      </section>
      <section>
        <h2 id="privacy-section-8">8. Cookies, mapy a meranie návštevnosti</h2>
        <p>
          Cookies a obdobné technológie ukladajú informácie vo vašom zariadení alebo umožňujú prístup k nim. Nevyhnutné
          technológie používame na fungovanie a zabezpečenie služby a zapamätanie vašich volieb. Ostatné sa aktivujú až
          po vašom súhlase s príslušným účelom.
        </p>
        <p>
          Analytické cookies nám pomocou Google Analytics umožňujú porozumieť návštevnosti a používaniu služby. Môžu
          zahŕňať identifikátor prehliadača, informácie o zariadení, zdroji návštevy a interakciách. Obsah hlásení,
          kontakty, fotografie ani presnú polohu zvieraťa do analytiky neposielame.
        </p>
        <p>
          Marketingové technológie slúžia na meranie účinnosti kampaní a prípadné zobrazovanie relevantnej reklamy.
          Použijeme iba nástroje uvedené v aktuálnych nastaveniach cookies a až po marketingovom súhlase. Nový nástroj
          nezačneme používať len preto, že je všeobecne spomenutý v týchto zásadách.
        </p>
        <p>
          Google Maps slúži na určenie miesta zvieraťa. Povolenie polohy zariadenia v prehliadači je samostatné a
          nenahrádza súhlas s nepovinnými cookies. Polohu môžete zadať aj ručne. Ak mapová integrácia vyžaduje súhlas s
          nepovinnými technológiami, mapu načítame až po jeho udelení a zachováme možnosť zadať miesto bez nej.
        </p>
        <p>
          V nástroji CookieYes môžete prijať všetky nepovinné cookies, odmietnuť ich alebo vybrať jednotlivé kategórie.
          Voľbu môžete kedykoľvek zmeniť cez odkaz „Nastavenia cookies“. Odmietnutie analytických a marketingových
          cookies nebráni odoslaniu hlásenia.
        </p>
        <p>
          Aktuálny zoznam konkrétnych cookies a obdobných technológií, ich poskytovateľov, účelov a životnosti nájdete v
          nastaveniach cookies. Doba uloženia cookie v zariadení sa môže líšiť od doby uchovávania údajov u
          poskytovateľa. Právnym základom nepovinného spracúvania je súhlas podľa čl. 6 ods. 1 písm. a) GDPR; pri
          nevyhnutnom zabezpečení oprávnený záujem a pri preukazovaní súhlasu aj zákonná povinnosť.
        </p>
      </section>
      <section>
        <h2 id="privacy-section-9">9. Ako dlho údaje uchovávame</h2>
        <p>
          Údaje uchovávame podľa účelu, nie neobmedzene. Nižšie uvedené maximá neznamenajú, že každý údaj potrebujeme
          počas celej doby. Nepotrebné kontakty a prílohy odstraňujeme skôr. Dlhšie uchovanie konkrétneho podkladu musí
          mať samostatný dôvod.
        </p>
        <p>
          Na identifikujúce podklady o trestnej činnosti sa trojročná lehota neuplatňuje automaticky. Ich uchovanie
          obmedzujeme na rozsah a čas, na ktoré máme osobitné zákonné oprávnenie na oznámenie a súčinnosť alebo iný
          konkrétne posúdený účel podľa čl. 10 GDPR.
        </p>
        <div class="privacy-table-scroll" tabindex="0" role="region" aria-labelledby="privacy-section-9">
          <table class="privacy-table">
            <thead>
              <tr>
                <th scope="col">Kategória údajov</th>
                <th scope="col">Doba alebo pravidlo uchovávania</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Hlásenia, priebeh vypĺňania, komunikácia a prílohy</th>
                <td>
                  Počas riešenia prípadu a následného overovania výsledku. Po uzavretí najviac 3 roky, len v rozsahu
                  potrebnom na zdokumentovanie postupu, opakované riešenie súvisiaceho prípadu alebo ochranu konkrétnych
                  práv. Potrebu ďalšieho uchovania preverujeme najmenej raz ročne.
                </td>
              </tr>
              <tr>
                <th scope="row">Prebiehajúce konania a konkrétne nároky</th>
                <td>
                  Potrebné podklady do právoplatného skončenia konania a uplynutia relevantných lehôt na uplatnenie
                  alebo obranu konkrétnych nárokov. Plošné predĺženie uchovania všetkých prípadov sa neuplatní.
                </td>
              </tr>
              <tr>
                <th scope="row">Neodoslané rozpracované formuláre</th>
                <td>Najviac 30 dní od poslednej aktivity, ak ich používateľ skôr neodstráni.</td>
              </tr>
              <tr>
                <th scope="row">Newsletter a telefonické oslovenie</th>
                <td>
                  Do odvolania príslušného súhlasu alebo ukončenia danej komunikácie. Odhlásenie z newslettera nemá
                  vplyv na potrebnú komunikáciu o hlásení.
                </td>
              </tr>
              <tr>
                <th scope="row">Záujem o dobrovoľníctvo</th>
                <td>
                  Do odvolania súhlasu alebo skončenia príslušného náboru; pri priebežnom nábore najviac 2 roky od
                  posledného kontaktu, potom si záujem opätovne overíme.
                </td>
              </tr>
              <tr>
                <th scope="row">Dary a účtovné doklady</th>
                <td>
                  Účtovné doklady počas 10 rokov nasledujúcich po roku, ktorého sa týkajú. Ostatné údaje po dobu plnenia
                  zmluvy a riešenia konkrétnych nárokov.
                </td>
              </tr>
              <tr>
                <th scope="row">Dôkazy o súhlasoch a odmietnutiach</th>
                <td>
                  Počas používania súhlasu a následne po dobu potrebnú na preukázanie zákonnosti. Ak sa uplatní § 116
                  zákona č. 452/2021 Z. z., príslušný dôkaz uchovávame najmenej 4 roky od odvolania súhlasu alebo
                  uplatnenia námietky podľa zákona. Minimálny záznam o odmietnutí zostáva len na zabezpečenie, že vás
                  znovu neoslovíme.
                </td>
              </tr>
              <tr>
                <th scope="row">Technické záznamy a zálohy</th>
                <td>
                  Bežné technické záznamy najviac 90 dní. Pri bezpečnostnom incidente iba potrebné záznamy do jeho
                  vyriešenia a skončenia súvisiacich nárokov. Vymazané údaje sa zo záloh odstránia v najbližšom cykle,
                  najneskôr do 90 dní; zálohy sa nepoužívajú na bežnú prácu.
                </td>
              </tr>
              <tr>
                <th scope="row">Analytika a cookies</th>
                <td>
                  Údaje o používateľoch a udalostiach v Google Analytics najviac 14 mesiacov. Životnosť konkrétnych
                  cookies a prípadných marketingových identifikátorov je uvedená v nastaveniach cookies. Anonymné súhrny
                  bez možnosti identifikácie môžeme uchovávať dlhšie.
                </td>
              </tr>
              <tr>
                <th scope="row">Zverejnenie identifikovateľnej osoby na súhlas</th>
                <td>
                  Po dobu uvedenú v konkrétnom súhlase, najdlhšie do jeho odvolania. Po odvolaní zastavíme nové použitie
                  a odstránime obsah z miest, ktoré ovládame; už rozdané tlačoviny ani cudzie kópie nevieme spätne
                  stiahnuť.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h2 id="privacy-section-10">10. Vaše práva a odvolanie súhlasu</h2>
        <p>
          Za podmienok GDPR môžete žiadať prístup k svojim údajom a ich kópiu, informáciu o zdroji, opravu nepresností,
          vymazanie alebo obmedzenie spracúvania. Právo na prenosnosť sa týka údajov, ktoré ste poskytli pri
          automatizovanom spracúvaní založenom na súhlase alebo zmluve.
        </p>
        <p>
          Súhlas môžete kedykoľvek odvolať na <a href="mailto:info@zverolinka.sk">info@zverolinka.sk</a>. Z newslettera
          sa odhlásite aj odkazom v každej správe; cookies zmeníte cez „Nastavenia cookies“. Jednotlivé súhlasy sú
          nezávislé. Odvolanie nemá vplyv na zákonnosť spracúvania pred jeho odvolaním. Ak už údaje dostal samostatný
          prevádzkovateľ na riešenie prípadu, ich ďalšie zákonné spracúvanie posudzuje podľa vlastných povinností.
        </p>
        <p>
          Na žiadosť odpovieme bez zbytočného odkladu, najneskôr do jedného mesiaca. Pri zložitých alebo početných
          žiadostiach môžeme lehotu predĺžiť najviac o ďalšie dva mesiace; v prvom mesiaci vám vysvetlíme dôvody. Ak je
          to potrebné, primerane overíme vašu totožnosť.
        </p>
        <p>
          Máte právo podať sťažnosť na Úrad na ochranu osobných údajov Slovenskej republiky,
          <a href="https://www.dataprotection.gov.sk/">www.dataprotection.gov.sk</a>. Svoje práva môžete uplatniť aj na
          súde.
        </p>
        <p><strong>Právo namietať</strong></p>
        <p>
          Proti spracúvaniu založenému na oprávnenom záujme môžete z dôvodov svojej konkrétnej situácie namietať.
          Spracúvanie potom zastavíme, ak nepreukážeme prevažujúce závažné oprávnené dôvody alebo dôvody na uplatnenie
          či obranu právnych nárokov. Proti priamemu marketingu môžete namietať kedykoľvek; na tento účel potom údaje
          ďalej nepoužijeme.
        </p>
      </section>
      <section>
        <h2 id="privacy-section-11">11. Bezpečnosť a automatizované spracúvanie</h2>
        <p>
          Prístup k údajom obmedzujeme podľa úlohy a potreby riešiť konkrétny prípad. Poverené osoby a dobrovoľníci sú
          viazaní pravidlami dôvernosti. Používame primerané technické a organizačné opatrenia na ochranu pred
          neoprávneným prístupom, stratou a zneužitím.
        </p>
        <p>
          Aplikáciu používate bez používateľského účtu. Obnovenie rozpracovaného formulára je technická funkcia služby;
          neposkytuje sa verejný prístup k hláseniam.
        </p>
        <p>
          Pri riešení hlásení nevykonávame výlučne automatizované rozhodovanie s právnymi alebo obdobne významnými
          účinkami na ľudí podľa čl. 22 GDPR. Odporúčanie kontaktu alebo postupu vychádza z údajov o situácii; podnety
          na týranie a zanedbávanie posudzuje tím Zvieracieho ombudsmana.
        </p>
      </section>
      <section>
        <h2 id="privacy-section-12">12. Rozpoznávanie zvieraťa pomocou AI</h2>
        <p>
          Po výbere možnosti „Rozpoznať zviera pomocou AI“ odošleme zmenšenú kópiu prvej fotografie bez technických
          metadát cez Vercel AI Gateway modelu od OpenAI. Služba navrhne druh zvieraťa, ktorý môžete potvrdiť. Druh
          môžete kedykoľvek vybrať aj ručne. Na rozpoznanie použite záber samotného zvieraťa bez ľudí a identifikačných
          údajov. Do služby AI neposielame videá, ďalšie fotografie ani kontaktné údaje, polohu či opis z formulára.
        </p>
        <p>
          Pre požiadavku nastavujeme spracovanie modelom v EÚ a smerovanie k poskytovateľovi bez uchovávania vstupu a
          výstupu a bez použitia týchto údajov na trénovanie modelu. Vercel môže uchovávať technické údaje o požiadavke.
          Pri prípadnom prístupe mimo Európskeho hospodárskeho priestoru platia informácie o zárukách v časti 7. Na
          pôvodnú fotografiu priloženú k hláseniu sa vzťahujú lehoty v časti 9.
        </p>
      </section>
      <section>
        <h2 id="privacy-section-13">13. Zmeny zásad</h2>
        <p>
          Tieto zásady sú spoločné pre webovú stránku a aplikáciu Zverolinka. Pri zmene účelov alebo podmienok
          spracúvania ich aktualizujeme a podľa potreby vás o zmene informujeme ešte pred novým použitím údajov. Ak je
          potrebný nový súhlas, vyžiadame si ho samostatne.
        </p>
      </section>
    </article>
    <footer class="privacy-footer border-t border-primary-light bg-surface" lang="sk">
      <div class="privacy-footer__columns">
        <div>
          <RouterLink :to="shellFixture.homeTarget">
            <img :src="logo" :alt="shellFixture.props.home" width="62" height="40" />
          </RouterLink>
          <p class="mt-4">Zverolinka pomáha nájsť zraneným a ohrozeným zvieratám včasnú pomoc.</p>
        </div>
        <div>
          <h2 class="font-bold">Sledujte nás</h2>
          <ul class="mt-6 flex flex-wrap gap-8">
            <li v-for="social in socials" :key="social.name">
              <a :href="social.href" :aria-label="social.name">
                <img :src="social.image" alt="" width="40" height="40" />
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h2 class="font-semibold">Kontakt</h2>
          <p class="mt-1">
            Máte otázky alebo chcete spolupracovať?<br />
            Napíšte nám na <a href="mailto:info@zverolinka.sk">info@zverolinka.sk</a>
          </p>
        </div>
      </div>
      <div class="privacy-footer__legal">
        <p>© 2026 Zverolinka. Všetky práva vyhradené.</p>
        <img :src="footerDivider" alt="" width="1" height="16" class="hidden sm:block" />
        <RouterLink :to="{ name: 'privacy' }" class="font-semibold underline">Ochrana osobných údajov</RouterLink>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.privacy-policy {
  width: 100%;
  max-width: 90rem;
  margin-inline: auto;
  padding: clamp(1.25rem, 3vw, 2rem) clamp(1rem, 7.22vw, 6.5rem);
  font-size: 1rem;
  line-height: 1.5rem;
  overflow-wrap: anywhere;
}

.privacy-policy h1 {
  padding-block: 1.5rem;
  color: var(--color-primary);
  font-size: clamp(1.5rem, 3vw, 2rem);
  font-weight: 700;
  letter-spacing: -0.01em;
  line-height: 1.25;
}

.privacy-policy section {
  margin-block-start: 1rem;
}

.privacy-policy h2 {
  margin-block-end: 0.25rem;
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  line-height: 1.75rem;
}

.privacy-policy p + p {
  margin-block-start: 0.25rem;
}

.privacy-policy a,
.privacy-footer a[href^='mailto:'] {
  color: var(--color-accent);
  font-weight: 600;
  text-decoration: underline;
}

.privacy-policy a[href^='https:'] {
  color: var(--color-primary);
}

.privacy-table-scroll {
  overflow-x: auto;
  margin-block: 1rem;
}

.privacy-table {
  width: 100%;
  min-width: 36rem;
  table-layout: fixed;
  border-collapse: separate;
  border-spacing: 0;
  text-align: left;
  letter-spacing: -0.01em;
  line-height: 1.375rem;
}

.privacy-table thead {
  color: white;
  font-size: 1.25rem;
  line-height: 1.75rem;
}

.privacy-table thead th {
  background: var(--color-primary);
}

.privacy-table thead th:first-child {
  width: 25%;
  border-radius: 0.75rem 0 0 0.75rem;
}

.privacy-table thead th:last-child {
  border-radius: 0 0.75rem 0.75rem 0;
}

.privacy-table :is(th, td) {
  padding: 0.75rem 1rem;
}

.privacy-table tbody th {
  font-weight: 600;
}

.privacy-table tbody tr + tr {
  background: url('@/assets/privacy/row-divider.svg') left top repeat-x;
}

.privacy-table tbody tr:nth-child(even) {
  background-color: color-mix(in srgb, var(--color-primary-light) 20%, transparent);
}

.privacy-footer {
  margin-top: auto;
  padding: 1.5rem clamp(1rem, 3vw, 2.5rem);
  overflow-wrap: anywhere;
}

.privacy-footer__columns {
  display: grid;
  max-width: 85rem;
  margin-inline: auto;
  gap: 1.5rem;
  padding-block-end: 1rem;
  border-block-end: 1px solid var(--color-primary-light);
  font-size: 1.25rem;
  line-height: 1.75rem;
}

.privacy-footer__legal {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 0.5rem 1rem;
  padding-block-start: 1rem;
  color: var(--color-primary);
  font-size: 0.75rem;
  line-height: 1rem;
}

@media (min-width: 48rem) {
  .privacy-footer__columns {
    grid-template-columns: 1fr minmax(12rem, 25%) 1fr;
  }
}

@media (min-width: 64rem) {
  .privacy-table tbody tr {
    height: 5.625rem;
  }

  .privacy-table--providers tbody tr {
    height: 4.25rem;
  }
}
</style>
