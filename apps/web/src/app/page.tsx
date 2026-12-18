import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Store } from 'lucide-react'
import { categories } from '@jain/core'
import { HeroMedia } from '@/features/HeroMedia'
import { Featured } from '@/features/Catalogue'
const labels = [
  'Earbuds',
  'Headphones',
  'Neckbands',
  'Speakers',
  'Wired Earphones',
  'Chargers',
  'Cables',
  'Accessories',
]
export default function Home() {
  return (
    <>
      <section className="hero">
        <HeroMedia />
        <div className="wrap">
          <div className="copy">
            <div className="eyebrow">
              <i />
              boAt Audio Collection
            </div>
            <h1>
              Feel the Sound.
              <br />
              <em>Own the Moment.</em>
            </h1>
            <p>Discover premium boAt audio products at competitive prices.</p>
            <div className="actions">
              <Link prefetch={false} className="btn" href="/shop">
                Shop Now <ArrowRight size={18} />
              </Link>
              <Link prefetch={false} href="/retailer" className="btn outline-btn">
                <Store size={18} /> Become a Retailer
              </Link>
            </div>
          </div>
        </div>
      </section>
      <section className="wrap category-section">
        <div className="heading">
          <h2>Shop by Category</h2>
          <Link prefetch={false} href="/shop">
            View all <ArrowRight size={17} />
          </Link>
        </div>
        <div className="tiles">
          {categories.map((c, i) => (
            <Link prefetch={false} key={c} href={'/shop?filter=' + encodeURIComponent(c)}>
              <span>
                <Image
                  unoptimized
                  alt=""
                  src={'/category-' + i + '.webp'}
                  width={144}
                  height={144}
                />
              </span>
              {labels[i]}
            </Link>
          ))}
        </div>
      </section>
      <Featured />
      <section className="wrap wholesale">
        <div>
          <Store size={25} />
          <h2>Buying for your store?</h2>
          <p>Apply for a retailer account to access wholesale prices.</p>
        </div>
        <Link prefetch={false} className="btn" href="/retailer">
          Become a Retailer <ArrowRight size={17} />
        </Link>
      </section>
    </>
  )
}
