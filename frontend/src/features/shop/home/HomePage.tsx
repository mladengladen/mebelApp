import { useTranslation } from 'react-i18next'
import { Seo } from '../../../components/seo/Seo'
import { useHomeData } from './hooks/useHomeData'
import { HomeHero } from './components/HomeHero'
import { HomeIntro } from './components/HomeIntro'
import { CategoryIndex } from './components/CategoryIndex'
import { BannerCarousel } from './components/BannerCarousel'
import { NewArrivals } from './components/NewArrivals'
import { CraftStory } from './components/CraftStory'
import { ServiceStrip } from './components/ServiceStrip'

export function HomePage() {
  const { t } = useTranslation('common')
  const { articles, categories, banners, loading } = useHomeData()

  return (
    <>
      <Seo title={`Mebel — ${t('homeHeadline')}`} description={t('homeSubtext')} />
      <HomeHero />
      <BannerCarousel banners={banners} />
      <HomeIntro />
      <CategoryIndex categories={categories} loading={loading} />
      <NewArrivals articles={articles} loading={loading} />
      <CraftStory />
      <ServiceStrip />
    </>
  )
}
