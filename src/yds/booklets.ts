// Links to ÖSYM's own files. The booklets are ÖSYM's copyright, so MPenG never copies them:
// the user downloads the file from ÖSYM and adds it to the app on their own phone.
const O = 'https://dokuman.osym.gov.tr/';
const P = `${O}pdfdokuman/`;

export interface Booklet { title: string; url: string; full: boolean }

const full = (title: string, url: string): Booklet => ({ title, url, full: true });
const tenth = (title: string, url: string): Booklet => ({ title, url, full: false });

export const BOOKLETS: Booklet[] = [
  tenth('2026 YDS/1', `${P}2026/YDS-1/TSK/ing_yd1d05042026.pdf`),
  tenth('2025 YDS/2', `${P}2025/YDS-2/TSK/ingilizce_yd2d16112025.pdf`),
  tenth('2025 YDS/İngilizce', `${P}2025/YDS-INGILIZCE/yds_ing_kitapcik05072025.pdf`),
  tenth('2025 YDS/1', `${P}2025/YDS-1/TSK/ing_yd1d09032025.pdf`),
  tenth('2024 YDS/2', `${P}2024/YDS-2/ingilizce_tskpd03112024.pdf`),
  tenth('2024 YDS/1', `${P}2024/YDS-1/ing_ydd24032024.pdf`),
  tenth('2023 YDS/2', `${P}2023/YDS-2/ingilizce_tsk_22102023.pdf`),
  tenth('2023 YDS/1', `${P}2023/YDS-1/ingilizce09042023.pdf`),
  tenth('2022 YDS/2', `${P}2022/YDS-2/ingilizce_tsk_23102022.pdf`),
  tenth('2022 YDS/1', `${P}2022/YDS-1/yds1_ingilizce_tsk_10042022.pdf`),
  full('2021 YDS/2', `${P}2021/YDS-2/CS/YDS2_ingilizce.pdf`),
  full('2021 YDS/1', `${P}2021/YDS-1/CS/YDS1_ingilizce.pdf`),
  full('2020 YDS/1', `${P}2020/YDS-1/CS/YDS1_ingilizce.pdf`),
  full('2019 YDS/3', `${P}2019/YDS-3/CS/YDS3_kitapcik.pdf`),
  full('2019 YDS/2', `${P}2019/YDS-2/CS/YDS2_ingilizce.pdf`),
  full('2019 YDS/1', `${P}2019/YDS-1/CS/YDS1_ingilizce.pdf`),
  full('2018 YDS/3', `${P}2018/YDS-3/yds3_ingilizce12112019.pdf`),
  full('2018 Sonbahar', `${P}2018/YDSSONBAHAR/CS/yds_sonbahar_ingilizce12112019.pdf`),
  full('2018 İlkbahar', `${P}2018/YDSILKBAHAR/CS/ING24072018.pdf`),
  full('2017 Sonbahar', `${P}2017/YDSSONBAHAR/2017_YDS_Sonbahar_Ingilizce.pdf`),
  full('2017 İlkbahar', `${P}2017/YDSILKBAHAR/2017_YDS_Ilkbahar_Ingilizce.pdf`),
  full('2016 Sonbahar', `${P}2016/YDSSONBAHAR/2016_YDS_Sonbahar_Ingilizce.pdf`),
  full('2016 İlkbahar', `${P}2016/YDSILKBAHAR/2016_YDS_ILKBAHAR_INGILIZCE.pdf`),
  full('2015 Sonbahar', `${P}2015/YDSSONBAHAR/2015_YDS_SONBAHAR_INGILIZCE.pdf`),
  full('2015 İlkbahar', `${P}2015/YDSILKBAHAR/2015_YDS_ILKBAHAR_INGILIZCE.pdf`),
  full('2014 Sonbahar', `${P}2014/YDS/sonbahar/2014_YDS_SONBAHAR_INGILIZCE.pdf`),
  full('2014 İlkbahar', `${P}2014/YDS/2014_YDS_ILKBAHAR_INGILIZCE.pdf`),
  full('2013 Sonbahar', `${P}2013/YDS/SONBAHAR/2013_YDS_SONBAHAR_INGILIZCE.pdf`),
  full('2013 İlkbahar', `${O}web/eskidosyalar/2434.pdf`),
];
