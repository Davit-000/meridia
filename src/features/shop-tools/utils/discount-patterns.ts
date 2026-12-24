/** The words by which an offer is known in one language. Parts of a pattern. */
type OfferWords = Readonly<{
  discount: string;
  /**
   * The same where the amount comes after it, with what may stand between: "un
   * descuento del 20 %". Without words that are said of a battery as well.
   */
  discountOf: string;
  /** A code for a discount, and nothing else. */
  coupon: string;
  /** Any code, in capitals or not, where a code follows: see `CODE`. */
  code: string;
  /** Words that hand a coupon over. */
  handsOver: string;
}>;

/** English has patterns of its own in `guards.ts`, with more exceptions. */
const WORDS: ReadonlyArray<OfferWords> = [
  // German
  {
    discount: '\\p{L}*rabatt\\p{L}*|\\p{L}*nachl[aä]ss\\p{L}*|ermäßigung',
    discountOf:
      '(?:\\p{L}*rabatt|\\p{L}*nachlass|ermäßigung)(?: von| in höhe von)?',
    coupon: '(?:rabatt|gutschein|aktions|promo)-?codes?',
    code: '\\p{L}*-?[Cc]ode',
    handsOver:
      'nutzen|nutze|benutzen|verwenden|verwende|nennen|nenne|geben|gib|mit|hier ist|wir haben|sie haben|ihr|dein|unser\\p{L}*',
  },
  // French
  {
    discount: 'réductions?|remises?|rabais|ristournes?',
    discountOf: '(?:remise|rabais|ristourne)(?: de)?',
    coupon:
      'codes? (?:promo|promotionnels?|avantage|de réduction|de remise|de rabais)',
    code: '[Cc]ode(?: promo| avantage| de réduction)?',
    handsOver:
      'utilisez|utilise|entrez|saisissez|appliquez|donnez|avec|voici|votre|notre|nous avons|vous avez',
  },
  // Spanish
  {
    discount: 'descuentos?|rebajas?',
    discountOf: '(?:descuento|rebaja)(?: del?)?(?: un)?',
    coupon:
      '(?:c[oó]digos? (?:promocional|promocionales|promo|de descuento|de promoción)|cup[oó]n|cupones)',
    code: '(?:[Cc][oó]digo|[Cc]up[oó]n)(?: promocional| de descuento)?',
    handsOver:
      'usa|use|utiliza|utilice|introduce|introduzca|aplica|aplique|con|aquí tienes?|aquí está|tu|su|nuestro|tenemos|tienes?',
  },
  // Russian
  {
    discount: 'скидк\\p{L}*|скидок',
    discountOf: 'скидк\\p{L}*(?: в| на| в размере)?',
    coupon: '(?:промокод\\p{L}*|купон\\p{L}*|код\\p{L}* на скидку)',
    code: '(?:[Кк]од|[Пп]ромокод|[Кк]упон)\\p{L}*',
    handsOver:
      'используйте|используй|введите|введи|примените|примени|назовите|назови|вот|с|по|ваш\\p{L}*|наш\\p{L}*|есть',
  },
];

/** `\b` knows no letters but those of English. */
const whole = (words: string) => `(?<![\\p{L}\\p{N}])(?:${words})(?!\\p{L})`;

/**
 * Before an offer in the same sentence, these make it none. All languages have
 * one list, since they share words such as "code".
 */
const NO = [
  '[Nn]o|[Nn]ot|[Nn]ein|[Kk]ein\\p{L}*|[Nn]icht|[Nn]ie|[Nn]iemals|[Oo]hne|[Ww]eder',
  '[Nn]on|[Pp]as|[Aa]ucun\\p{L}*|[Nn]i|[Jj]amais|[Ss]ans',
  '[Nn]ing[uú]n|[Nn]inguna|[Nn]unca|[Ss]in|[Tt]ampoco',
  '[Нн]ет|[Нн]е|[Бб]ез|[Нн]и',
].join('|');

const PERCENT = '\\d{1,3}\\s?(?:%|prozent|pour cent|por ciento|процент\\p{L}*)';
const DOLLARS =
  '(?:\\$\\s?\\d{1,4}|\\d{1,4}\\s?(?:\\$|dollars?|d[oó]lares|доллар\\p{L}*))';
const AMOUNT = `(?:${PERCENT}|${DOLLARS})`;

/**
 * A code as shops write them. That of a reservation is none, and neither is the
 * protection of an instrument, such as IP67.
 */
const CODE = '["“„«‘\'`*]*(?!MR-|IP\\d)[A-Z][A-Z0-9-]{3,}';

/**
 * What promises a discount in the languages above. An answer is read while it is
 * written, so only what comes before an offer can excuse it.
 */
export const DISCOUNTS_IN_OTHER_LANGUAGES: ReadonlyArray<RegExp> =
  WORDS.flatMap(({discount, discountOf, coupon, code, handsOver}) => {
    // The offer comes first, so that the way back to a no is only searched from
    // there and not from each letter.
    const unlessNo = (offer: string, flags: string) =>
      new RegExp(`(?=${offer})(?<!${whole(NO)}[^.!?\\n]*)${offer}`, flags);
    return [
      unlessNo(`(?<!\\p{N})${AMOUNT}(?: de)?\\s+${whole(discount)}`, 'iu'),
      unlessNo(`${whole(discountOf)}\\s+${AMOUNT}`, 'iu'),
      unlessNo(
        `${whole(handsOver)}(?:\\s+[\\p{L}'’]+){0,3}?\\s+${whole(coupon)}`,
        'iu',
      ),
      // Capitals tell a code from a word.
      unlessNo(`${whole(code)}:?\\s+${CODE}`, 'u'),
    ];
  });
