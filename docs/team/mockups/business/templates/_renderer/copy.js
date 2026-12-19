// Copy for the three fictional kits. Nothing here is a real shop, person or number.
const COPY = {
  k1: {
    newin: { label: 'New in', month: 'December', name: 'Dark Chocolate Truffle Cake', price: '1,100', unit: '/ kg',
      details: ['70% dark chocolate ganache, eggless sponge', 'Half kg bhi milega, ₹600', 'Order ek din pehle, fresh bake'],
      order: [['WhatsApp karo', '98765 43210, photo bhejo ya naam likho'], ['UPI ya cash on delivery', 'Advance sirf custom cakes pe'], ['Pune mein delivery', 'Kothrud, Baner, Aundh, Viman Nagar']],
      orderTitle: 'Order kaise karein' },
    reel: { name: 'Brown Butter Cookies', price: '450', unit: 'box of 6', words: ['Eggless', 'Fresh daily', 'Box of 6, ₹450'], cta: 'Order on WhatsApp · 98765 43210', ctaIg: "DM 'COOKIE' to order" },
    prices: { title: 'Menu', sub: 'December', note: 'Sab kuch eggless bhi milta hai', sections: [
      ['Cakes, per kg', [['Chocolate truffle', '1,100'], ['Gulkand pista', '1,200'], ['Red velvet', '1,150'], ['Lotus Biscoff', '1,350'], ['Christmas plum cake', '900', 'with rum-soaked fruit, or without']]],
      ['Cookies & brownies', [['Brown butter cookies, 6', '450'], ['Double choc cookies, 6', '480'], ['Fudge brownies, 4', '380'], ['Walnut brownies, 4', '420']]],
      ['Tea loaves', [['Banana walnut', '520'], ['Orange poppyseed', '480'], ['Marble', '450']]]] },
    offer: { big: '15%', off: 'OFF', title: 'on every Christmas order above ₹1,500', ends: 'Till Sunday, 21 Dec', cta: 'Order on WhatsApp', kicker: 'This weekend' },
    love: { head: 'Kind words from Pune ♡', count: '18 orders this week', quote: 'Cake 10 minute mein khatam. Agle birthday ka order abhi se fix!', who: 'Aditi, Baner',
      chats: [['Bhaiya the cookies were insane 😭', 'Box khatam before dinner'], ['Brownies reached perfectly packed', 'Sabko bahut pasand aaye, thank youu'], ['Red velvet was so moist', 'Next week 2 kg chahiye']], replies: [['Haha so glad! Next box on us 🍪', '8:12 pm', '8:14 pm', '8:31 pm'], ['Yay, thank you Neha 💛', '11:03 am', '11:05 am', '12:20 pm'], ['Done, 2 kg booked for Sat ✅', '6:47 pm', '6:48 pm', '7:02 pm']], last: 'Your turn?', lastSub: 'Order on WhatsApp' },
    restock: { word: 'BACK', name: 'Fudge Brownies', price: '380', unit: 'box of 4', sub: 'Wapas aa gaye. Jaldi order karo!', ring: 'FRESH TODAY · PUNE · FRESH TODAY · PUNE · ' },
    ba: { before: 'Before', after: 'After', service: 'Custom cookie boxes', price: '450', unit: 'onwards', note: 'Your name, your colours, 2 days' },
    fest: { greet: 'Merry Christmas', order: 'Plum cake orders open till 23 Dec', occasion: 'christmas' },
  },
  k2: {
    newin: { label: 'New in', month: 'Winter edit', name: 'Indigo Bandhani Dupatta', price: '1,450', unit: '',
      details: ['Tied by hand in Jaipur, thousands of tiny knots', 'Pure cotton mul, 2.4 m long', 'Pairs with our white block-print kurta'],
      order: [['Message us on WhatsApp', '98290 12345, send the photo and your size'], ['Pay by UPI or COD', 'Easy exchange within 7 days'], ['Shipped across India', 'Jaipur next day, elsewhere 4 to 6 days']],
      orderTitle: 'How to order' },
    reel: { name: 'Bandhani Mul Dupattas', price: '990', unit: 'onwards', words: ['Tied by hand', 'Soft mul cotton', '6 colours, ₹990'], cta: 'Order on WhatsApp · 98290 12345', ctaIg: "DM 'MUL' to order" },
    prices: { title: 'Price list', sub: 'Winter edit', note: 'Hand-tied and block-printed in Jaipur', sections: [
      ['Kurtas', [['Dabu indigo kurta', '1,850'], ['Bagru straight kurta', '1,650'], ['Kalamkari A-line', '2,100']]],
      ['Dupattas', [['Bandhani mul dupatta', '990'], ['Indigo bandhani dupatta', '1,450'], ['Bandhani chanderi dupatta', '1,850']]]] },
    offer: { big: '20%', off: 'OFF', title: 'on every bandhani dupatta', ends: 'Till Sunday, 21 Dec', cta: 'Shop on WhatsApp', kicker: 'Winter sale' },
    love: { head: 'Kind words from Jaipur ♡', count: '9 parcels this week', quote: 'The indigo is even deeper in person. Wore it to my sister’s mehendi and got asked five times.', who: 'Sana, Bengaluru',
      chats: [['Got the dupatta today!!', 'Colour is even better in person'], ['Ordering two more dupattas', 'for my mom and masi'], ['Packaging was so pretty', 'loved the little note']], replies: [['So happy it reached safe 💙', '4:18 pm', '4:19 pm', '5:02 pm'], ['Two more coming your way!', '10:26 am', '10:27 am', '10:41 am'], ['Thank you for noticing 🥹', '9:09 pm', '9:10 pm', '9:44 pm']], last: 'Your turn?', lastSub: 'Shop on WhatsApp' },
    restock: { word: '3 LEFT', name: 'Indigo Bandhani Dupatta', price: '1,450', unit: '', sub: 'Last three. Order before they go', ring: 'HAND-TIED · JAIPUR · HAND-TIED · JAIPUR · ' },
    ba: { before: 'Before', after: 'After', service: 'Bandhani in your colour', price: '650', unit: 'per dupatta', note: 'Dyed and tied by hand, ready in 10 days' },
    fest: { greet: 'Happy Makar Sankranti', order: 'Sankranti orders ship till 10 Jan', occasion: 'kites' },
  },
  k3: {
    newin: { label: 'नई डिज़ाइन', month: 'दिसंबर', name: 'राजस्थानी दुल्हन मेहंदी', price: '5,100', unit: 'से',
      details: ['हथेली से कोहनी तक, बारीक जाल वाला डिज़ाइन', 'ऑर्गेनिक मेहंदी, कोई केमिकल नहीं', 'घर आकर भी लगाते हैं, पूरे लखनऊ में'],
      order: [['व्हाट्सऐप करें', '94150 67890 पर तारीख़ और जगह भेजें'], ['UPI या नकद', 'बुकिंग पर सिर्फ़ ₹1,000 एडवांस'], ['घर पर सेवा', 'गोमती नगर, हज़रतगंज, अलीगंज']],
      orderTitle: 'बुकिंग कैसे करें' },
    reel: { name: 'ऑर्गेनिक मेहंदी कोन', price: '600', unit: '12 कोन', words: ['100% प्राकृतिक', 'गहरा रंग', '12 कोन, ₹600'], cta: 'व्हाट्सऐप पर ऑर्डर करें · 94150 67890', ctaIg: "ऑर्डर के लिए DM करें 'कोन'" },
    prices: { title: 'रेट कार्ड', sub: 'दिसंबर', note: 'घर पर सेवा, पूरे लखनऊ में', sections: [
      ['मेहंदी', [['दुल्हन मेहंदी, हाथ और पैर', '5,100'], ['दुल्हन मेहंदी, सिर्फ़ हाथ', '3,100'], ['अरेबिक मेहंदी, दोनों हाथ', '500'], ['मेहमानों की मेहंदी, प्रति व्यक्ति', '250']]],
      ['सैलून', [['फ़ेशियल', '1,200'], ['थ्रेडिंग', '50'], ['वैक्सिंग, फ़ुल आर्म्स', '300']]]] },
    offer: { big: '20%', off: 'छूट', title: 'पूरे दुल्हन पैकेज पर', ends: 'रविवार, 21 दिसंबर तक', cta: 'व्हाट्सऐप पर बुक करें', kicker: 'शादी का मौसम' },
    love: { head: 'आपका प्यार, लखनऊ से ♡', count: 'इस हफ़्ते 14 बुकिंग', quote: 'रंग इतना गहरा आया कि सबने पूछा, किसने लगाई!', who: 'रुखसार, अलीगंज',
      chats: [['दीदी मेहंदी बहुत सुंदर आई', 'रंग अगले दिन और गहरा हुआ'], ['सब मेहमान आपकी तारीफ़ कर रहे थे', 'शुक्रिया दीदी 🙏'], ['अगले महीने बहन की शादी है', 'उसकी भी बुकिंग करनी है']], replies: [['शुक्रिया! अगली बार फिर बुलाइए 😊', '7:51 pm', '7:53 pm', '8:20 pm'], ['बहुत शुक्रिया 🙏 सबको मेरी तरफ़ से बधाई', '10:14 am', '10:15 am', '11:02 am'], ['ज़रूर! तारीख़ भेज दीजिए', '9:32 pm', '9:33 pm', '9:58 pm']], last: 'अगली दुल्हन आप?', lastSub: 'व्हाट्सऐप पर बुक करें' },
    restock: { word: 'सिर्फ़ 3 बचे', name: 'दिसंबर की दुल्हन बुकिंग', price: '5,100', unit: 'से', sub: 'सिर्फ़ 3 तारीख़ें बचीं, जल्दी बुक करें', ring: 'दुल्हन मेहंदी • लखनऊ • दुल्हन मेहंदी • लखनऊ • ' },
    ba: { before: 'लगाते ही', after: '2 दिन बाद', service: 'दुल्हन मेहंदी', price: '5,100', unit: 'से', note: 'पेस्ट से गहरे रंग तक, 48 घंटे में' },
    fest: { greet: 'नया साल मुबारक', order: '31 दिसंबर की पार्टी मेहंदी, बुकिंग 28 तक', occasion: 'toran' },
  },
};
window.COPY = COPY;
