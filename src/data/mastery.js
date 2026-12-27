// Meesterschap: acht richtingen waarin je beter blijft worden als je vaardigheden en talenten bijna vol zitten. Elke rang
// geeft een klein beetje (dat telt mee in rules.js), en op de hoogste rang komt er een meesterkracht bij (game/mastery.js).
export const MASTER_AT = 25, MASTER_MAX = 10;

export const MASTERY = {
  hand: { name: 'Zware hand', text: '+1% schade', per: { dmgPct: 1 }, top: 'Elke achtste klap doet dubbele schade.' },
  oog: { name: 'Scherp oog', text: '+0,5% kritieke kans en +2% kritieke schade', per: { crit: 0.5, critdmg: 2 }, top: 'Een kritieke klap haalt een kwart tel van al je afkoeltijden af.' },
  vlug: { name: 'Vlugge voeten', text: '+0,7% aanvalssnelheid', per: { haste: 0.7 }, top: 'Na het wegduiken sla je 3 tellen lang 20% sneller.' },
  geest: { name: 'Heldere geest', text: '0,7% kortere afkoeltijd en +1% schade van vaardigheden', per: { cdr: 0.7, spell: 1 }, top: 'Eén op de acht keer is een vaardigheid meteen weer klaar, en kost ze geen mana.' },
  hart: { name: 'Groot hart', text: '+1% leven', per: { hpPct: 1 }, top: 'Zak je onder 35% leven, dan komt er meteen 30% bij. Daarna rust je hart 40 tellen uit.' },
  huid: { name: 'IJzeren huid', text: '+1,5% pantser', per: { armorPct: 1.5 }, top: 'Wie je van dichtbij raakt, krijgt zelf een tik en is 2 tellen traag.' },
  jacht: { name: 'Bazenjager', text: '+1% schade tegen elites en eindbazen', per: { elite: 1 }, top: 'Elites en eindbazen doen jou 8% minder schade.' },
  neus: { name: 'Neus voor schatten', text: '+2% goud en 1,5% betere buit', per: { gold: 2, magic: 1.5 }, top: 'In elke schatkist zit altijd een voorwerp.' },
};
