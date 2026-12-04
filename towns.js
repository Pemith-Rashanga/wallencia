// Town / city suggestions per district. The customer can pick from the list while typing,
// or type any town that is not listed. Add more towns here any time.
window.WTOWNS = {
  "Ampara": ["Ampara","Akkaraipattu","Kalmunai","Sammanthurai","Sainthamaruthu","Pottuvil","Uhana","Dehiattakandiya","Maha Oya","Addalaichenai","Nintavur","Samanthurai"],
  "Anuradhapura": ["Anuradhapura","Kekirawa","Thambuttegama","Eppawala","Medawachchiya","Mihintale","Galenbindunuwewa","Nochchiyagama","Padaviya","Rambewa","Horowpothana"],
  "Badulla": ["Badulla","Bandarawela","Haputale","Welimada","Mahiyanganaya","Hali-Ela","Ella","Passara","Diyatalawa","Lunugala","Soranathota"],
  "Batticaloa": ["Batticaloa","Kattankudy","Eravur","Valaichchenai","Chenkalady","Kaluwanchikudy","Oddamavadi","Kiran"],
  "Colombo": ["Colombo 1","Colombo 2","Colombo 3","Colombo 4","Colombo 5","Colombo 6","Colombo 7","Colombo 8","Colombo 9","Colombo 10","Colombo 11","Colombo 12","Colombo 13","Colombo 14","Colombo 15","Dehiwala","Mount Lavinia","Moratuwa","Nugegoda","Maharagama","Kotte","Sri Jayawardenepura Kotte","Rajagiriya","Battaramulla","Malabe","Kaduwela","Homagama","Piliyandala","Kesbewa","Boralesgamuwa","Kottawa","Pannipitiya","Athurugiriya","Avissawella","Kolonnawa","Ratmalana","Padukka","Hanwella","Thalawathugoda","Nawala","Pelawatta"],
  "Galle": ["Galle","Hikkaduwa","Ambalangoda","Elpitiya","Baddegama","Karapitiya","Bentota","Balapitiya","Akmeemana","Unawatuna","Ahangama","Habaraduwa","Nagoda","Neluwa","Yakkalamulla"],
  "Gampaha": ["Gampaha","Negombo","Ja-Ela","Wattala","Kelaniya","Kadawatha","Ragama","Minuwangoda","Nittambuwa","Veyangoda","Divulapitiya","Katunayake","Seeduwa","Mirigama","Kiribathgoda","Ganemulla","Delgoda","Biyagama","Peliyagoda","Dalugama","Yakkala","Wellampitiya","Kandana","Marandagahamula"],
  "Hambantota": ["Hambantota","Tangalle","Tissamaharama","Ambalantota","Beliatta","Weeraketiya","Suriyawewa","Walasmulla","Kataragama","Sooriyawewa","Angunakolapelessa"],
  "Jaffna": ["Jaffna","Chavakachcheri","Point Pedro","Nallur","Karainagar","Kopay","Tellippalai","Velanai","Manipay","Chunnakam","Kankesanthurai","Valvettithurai"],
  "Kalutara": ["Kalutara","Panadura","Horana","Beruwala","Aluthgama","Matugama","Bandaragama","Wadduwa","Ingiriya","Bulathsinhala","Agalawatta","Payagala","Dodangoda","Mathugama","Millaniya"],
  "Kandy": ["Kandy","Peradeniya","Katugastota","Gampola","Nawalapitiya","Pilimathalawa","Kadugannawa","Digana","Akurana","Wattegama","Menikhinna","Gelioya","Teldeniya","Talatuoya","Pallekele","Galagedara","Hasalaka","Ampitiya"],
  "Kegalle": ["Kegalle","Mawanella","Warakapola","Rambukkana","Aranayake","Galigamuwa","Ruwanwella","Deraniyagala","Yatiyantota","Dewalegama","Bulathkohupitiya"],
  "Kilinochchi": ["Kilinochchi","Paranthan","Pallai","Poonakary","Elephant Pass"],
  "Kurunegala": ["Kurunegala","Kuliyapitiya","Narammala","Wariyapola","Pannala","Melsiripura","Polgahawela","Mawathagama","Alawwa","Nikaweratiya","Galgamuwa","Ibbagamuwa","Hettipola","Maho","Giriulla","Bingiriya","Pothuhera"],
  "Mannar": ["Mannar","Nanattan","Madhu","Murunkan","Pesalai"],
  "Matale": ["Matale","Dambulla","Sigiriya","Galewela","Ukuwela","Rattota","Naula","Pallepola","Yatawatta","Laggala"],
  "Matara": ["Matara","Weligama","Akuressa","Dikwella","Kamburupitiya","Hakmana","Devinuwara","Thihagoda","Mirissa","Kekanadura","Morawaka","Pitabeddara","Deniyaya","Malimbada"],
  "Monaragala": ["Monaragala","Wellawaya","Bibile","Buttala","Kataragama","Medagama","Siyambalanduwa","Badalkumbura","Thanamalwila"],
  "Mullaitivu": ["Mullaitivu","Puthukkudiyiruppu","Oddusuddan","Mankulam","Thunukkai"],
  "Nuwara Eliya": ["Nuwara Eliya","Hatton","Talawakele","Nanu Oya","Ginigathhena","Maskeliya","Kotagala","Walapane","Ragala","Pundaluoya","Lindula","Kotmale"],
  "Polonnaruwa": ["Polonnaruwa","Kaduruwela","Hingurakgoda","Medirigiriya","Dimbulagala","Welikanda","Bakamuna","Aralaganwila"],
  "Puttalam": ["Puttalam","Chilaw","Wennappuwa","Marawila","Nattandiya","Dankotuwa","Anamaduwa","Kalpitiya","Madampe","Mundel","Pallama","Wanathavilluwa"],
  "Ratnapura": ["Ratnapura","Balangoda","Embilipitiya","Pelmadulla","Eheliyagoda","Kuruwita","Rakwana","Godakawela","Kalawana","Nivithigala","Opanayake","Kahawatta","Kolonna"],
  "Trincomalee": ["Trincomalee","Kinniya","Kantale","Mutur","Nilaveli","Kuchchaveli","Gomarankadawala","Seruwila"],
  "Vavuniya": ["Vavuniya","Cheddikulam","Nedunkeni","Omanthai","Settikulam"]
};
// Fills the town suggestion list for the chosen district.
window.WTownPicker = function (districtSel, townInput, datalist) {
  const fill = () => {
    const list = window.WTOWNS[districtSel.value] || [];
    datalist.innerHTML = list.map(t => `<option value="${t}"></option>`).join("");
    townInput.placeholder = districtSel.value ? "Start typing your town / city" : "Select district first";
  };
  districtSel.addEventListener("change", () => { townInput.value = ""; fill(); });
  fill();
};
