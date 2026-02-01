from django.contrib import admin
from .models import IdeaPost, UVTProjectCategory


@admin.register(UVTProjectCategory)
class UVTProjectCategoryAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'slug', 'order')
    list_editable = ('order',)
    ordering = ('order', 'name')


@admin.register(IdeaPost)
class IdeaPostAdmin(admin.ModelAdmin):
    list_display = ('id', 'nume', 'industrie', 'data_inceput', 'data_final', 'nr_de_utilizatori', 'nr_max_de_utilizatori', 'enable_disable')
    search_fields = ('nume', 'descriere')
    list_filter = ('industrie', 'data_inceput', 'enable_disable')
    ordering = ('id',)