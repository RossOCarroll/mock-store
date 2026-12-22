import { Link } from 'react-router'

function NotFoundPage() {
  return (
    <main className="container page">
      <h1 className="page__title">Page not found</h1>
      <Link to="/" className="button">
        Back to the store
      </Link>
    </main>
  )
}

export default NotFoundPage
